#!/usr/bin/env python3
"""Validate novel/manifest.json against actual files. Never modifies files or resolves conflicts."""
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HAN = re.compile(r"[\u4e00-\u9fff]")
VER = re.compile(r"版本\s*v(\d+)")
WC = re.compile(r"字数\s*(\d+)")

def body_han(text: str) -> int:
    lines = text.split("\n")
    i = 0
    if lines and lines[0].startswith("#"):
        i = 1
        while i < len(lines) and not lines[i].strip():
            i += 1
        if i < len(lines) and lines[i].startswith(">"):
            i += 1
    return len(HAN.findall("\n".join(lines[i:])))

def load():
    return json.loads((ROOT / "novel/manifest.json").read_text(encoding="utf-8"))

def validate(m=None, extra=None):
    m = m or load()
    issues, warnings = [], []
    required = ["schema_version", "novel_id", "title", "current_setting_version", "volumes", "id_scheme"]
    for k in required:
        if k not in m:
            issues.append({"level": "FATAL", "type": "missing_field", "detail": k})
    if not m.get("id_scheme", {}).get("immutable"):
        issues.append({"level": "FATAL", "type": "mutable_id_scheme", "detail": "chapter IDs must be immutable"})
    setting = m.get("current_setting_file")
    if setting and not (ROOT / setting).exists():
        issues.append({"level": "FATAL", "type": "missing_setting_file", "detail": setting})

    ids = []
    for vol in m.get("volumes", []):
        for ch in vol.get("chapters", []):
            cid = ch.get("id")
            ids.append(cid)
            cur = ch.get("current_version")
            f = ch.get("file")
            if cur is not None:
                if not f or not (ROOT / f).exists():
                    issues.append({"level": "FATAL", "type": "missing_current_file", "chapter_id": cid, "detail": f})
                else:
                    text = (ROOT / f).read_text(encoding="utf-8-sig")
                    actual = body_han(text)
                    mv = VER.search(text[:400])
                    mw = WC.search(text[:400])
                    if mv and int(mv.group(1)) != cur:
                        issues.append({"level": "MAJOR", "type": "version_mismatch", "chapter_id": cid, "file": f, "manifest": cur, "file_header": int(mv.group(1))})
                    if mw and int(mw.group(1)) != actual:
                        warnings.append({"level": "NOTE", "type": "header_vs_auto_wordcount", "chapter_id": cid, "file_header": int(mw.group(1)), "auto": actual, "detail": "历史计数口径差异，见 reports/wordcount-diff.json"})
                    if ch.get("word_count") != actual:
                        issues.append({"level": "MINOR", "type": "manifest_wordcount_mismatch", "chapter_id": cid, "manifest": ch.get("word_count"), "actual": actual})
            hist = ch.get("history", [])
            hvers = [h["version"] for h in hist]
            if len(hvers) != len(set(hvers)):
                issues.append({"level": "FATAL", "type": "duplicate_history_version", "chapter_id": cid})
            for h in hist:
                hf = h.get("file")
                if not hf or not (ROOT / hf).exists():
                    issues.append({"level": "FATAL", "type": "missing_history_file", "chapter_id": cid, "detail": hf})
            if cur is not None and cur not in hvers:
                warnings.append({"level": "NOTE", "type": "current_not_in_history", "chapter_id": cid, "detail": cur})
    dup = sorted({x for x in ids if ids.count(x) > 1})
    if dup:
        issues.append({"level": "FATAL", "type": "duplicate_chapter_id", "detail": dup})
    if extra:
        issues.extend(extra)
    return issues, warnings

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--json", action="store_true")
    p.add_argument("--conflict-demo", action="store_true", help="read-only simulation of a version conflict (acceptance test 1)")
    a = p.parse_args()
    extra = []
    if a.conflict_demo:
        m = load()
        ch = m["volumes"][0]["chapters"][0]
        ch["current_version"] = ch["current_version"] + 1
        extra.append({"level": "INFO", "type": "conflict_demo", "detail": "simulated version bump without touching files"})
    else:
        m = None
    issues, warnings = validate(m, extra)
    result = {"ok": not issues, "issues": issues, "warnings": warnings}
    print(json.dumps(result, ensure_ascii=False, indent=2) if a.json else (
        "OK: manifest consistent" if not issues else "\n".join(f"[{i['level']}] {i['type']} {i.get('chapter_id','')} {i['detail'] if 'detail' in i else ''}" for i in issues)))
    sys.exit(0 if not issues else 1)

if __name__ == "__main__":
    main()
