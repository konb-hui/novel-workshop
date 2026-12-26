#!/usr/bin/env python3
"""Compare setting progress/version descriptions against novel/manifest.json.

Writes reports/conflicts.json (empty list when consistent). Only reports; never edits the setting.
"""
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SETTING = ROOT / "novel" / "设定" / "设定_v20_当前.md"
MANIFEST = ROOT / "novel" / "manifest.json"
OUT = ROOT / "reports" / "conflicts.json"


def current_chapters(manifest):
    out = []
    for vol in manifest["volumes"]:
        for ch in vol["chapters"]:
            if ch.get("status") == "current":
                out.append(ch)
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--write", action="store_true", help="write reports/conflicts.json")
    a = p.parse_args()
    text = SETTING.read_text(encoding="utf-8")
    # Strip markdown code fence wrapper to get the JSON object
    m = re.search(r"\{.*\}", text, re.S)
    data = json.loads(m.group(0))
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    chapters = current_chapters(manifest)
    prose = [c for c in chapters if c["id"] != "PROLOGUE"]
    pro = next((c for c in chapters if c["id"] == "PROLOGUE"), None)
    conflicts = []

    def expect_pass(label, pattern, expected):
        found = re.search(pattern, data.get("基本信息", ""))
        if found and found.group(0) != expected:
            conflicts.append({"item": label, "setting_says": found.group(0), "actual": expected,
                              "resolution": "待用户确认，不擅自覆盖设定"})

    if pro and prose:
        c1 = prose[0]
        basic = f"当前进度：序章《无名之火》v{pro['current_version']}（{pro['word_count']} 纯汉字）与卷一第1章《{c1['title']}》v{c1['current_version']}（{c1['word_count']} 纯汉字）"
        m = re.search(r"当前进度：[^；。]+", data.get("基本信息", ""))
        if m and not m.group(0).startswith(basic):
            conflicts.append({"item": "设定·基本信息·当前进度", "setting_says": m.group(0), "actual": basic,
                              "resolution": "待用户确认，不擅自覆盖设定"})
        outline = data.get("章节大纲", "")
        for ch, pat in ((pro, r"序章《无名之火》v(\d+)（(\d+) 纯汉字）"), (c1, r"卷一第1章《裂缝》v(\d+)（(\d+) 纯汉字）")):
            mm = re.search(pat, outline)
            if mm and (int(mm.group(1)), int(mm.group(2))) != (ch["current_version"], ch["word_count"]):
                conflicts.append({"item": f"设定·章节大纲·{ch['id']}",
                                  "setting_says": mm.group(0),
                                  "actual": f"{ch['id']} v{ch['current_version']}（{ch['word_count']} 纯汉字）",
                                  "resolution": "待用户确认，不擅自覆盖设定"})
        online = f"当前线上定本：序章《无名之火》v{pro['current_version']}（{pro['word_count']} 纯汉字）、卷一第1章《{c1['title']}》v{c1['current_version']}（{c1['word_count']} 纯汉字）"
        mo = re.search(r"当前线上定本：[^，。]+", data.get("用户反馈与定稿要求", ""))
        if mo and not mo.group(0).startswith(online):
            conflicts.append({"item": "设定·用户反馈·当前线上定本", "setting_says": mo.group(0), "actual": online,
                              "resolution": "待用户确认，不擅自覆盖设定"})
    if a.write:
        OUT.write_text(json.dumps(conflicts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"conflicts": len(conflicts), "items": conflicts}, ensure_ascii=False))
    sys.exit(1 if conflicts else 0)


if __name__ == "__main__":
    main()
