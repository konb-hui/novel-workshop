#!/usr/bin/env python3
"""Check version consistency and generate chapter status report."""
import argparse, json, sys
from pathlib import Path
from validate_manifest import ROOT, validate, load

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--report", action="store_true", help="write reports/chapter-status.md")
    a = p.parse_args()
    issues, warnings = validate()
    m = load()
    lines = ["# 章节状态报告", "", f"> 生成口径：纯汉字（U+3400–U+9FFF），权威索引 `novel/manifest.json`", "",
             "| 章 ID | 标题 | 状态 | 现行版本 | 纯汉字 | 历史版本数 | 审校状态 |", "|---|---|---|---:|---:|---:|---|"]
    for vol in m["volumes"]:
        for ch in vol["chapters"]:
            lines.append(f"| {ch['id']} | {ch['title']} | {ch['status']} | {ch['current_version'] or '—'} | {ch['word_count']} | {len(ch['history'])} | {ch['review_status']} |")
    lines += ["", f"## 校验结果：{len(issues)} 项问题，{len(warnings)} 项提示", ""]
    for i in issues:
        lines.append(f"- [{i['level']}] {i['type']} {i.get('chapter_id','')} {i.get('detail','')}")
    if not issues:
        lines.append("- 无问题。")
    if a.report:
        out = ROOT / "reports/chapter-status.md"
        out.parent.mkdir(exist_ok=True)
        out.write_text("\n".join(lines) + "\n", encoding="utf-8")
        print(f"report written: {out.relative_to(ROOT)}")
    else:
        print("\n".join(lines))
    sys.exit(0 if not issues else 1)

if __name__ == "__main__":
    main()
