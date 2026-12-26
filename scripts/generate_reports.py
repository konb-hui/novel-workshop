#!/usr/bin/env python3
"""Generate consolidated status, experience-layer and conflict reports."""
import json, sys
from pathlib import Path
from validate_manifest import ROOT, validate, load

def main():
    issues, warnings = validate()
    m = load()
    reg = json.loads((ROOT / "knowledge/experience-registry.json").read_text(encoding="utf-8"))
    conflicts = json.loads((ROOT / "reports/conflicts.json").read_text(encoding="utf-8"))
    out = ["# 基础治理报告", "",
           f"- 现行设定：v{m['current_setting_version']}（{m['current_setting_file']}）",
           f"- 已写章节：{m['chapter_count']['written']}｜大纲章节：{m['chapter_count']['outlined']}｜正文历史版本：{m['chapter_count']['total_versions']}",
           f"- 经验卡：{reg['total']}（GLOBAL {reg['layers']['GLOBAL']} / GENRE {reg['layers']['GENRE']} / PROJECT {reg['layers']['PROJECT']} / USER {reg['layers']['USER']}，全部 pending）",
           f"- 版本一致性问题：{len(issues)}｜待确认冲突：{len(conflicts)}", "",
           "## 待用户确认的设定冲突（未擅自覆盖）", ""]
    for c in conflicts:
        out.append(f"- {c['item']}：设定写「{c['setting_says']}」，实际「{c['actual']}」。")
    out += ["", "## 自动化脚本", "",
            "- `python scripts/count_words.py --file <md>` 纯汉字计数",
            "- `python scripts/validate_manifest.py` 唯一索引与版本一致性校验",
            "- `python scripts/check_versions.py --report` 章节状态报告",
            "- `python scripts/validate_references.py` 路径与经验卡规范校验",
            "- `python scripts/generate_reports.py` 生成本报告", ""]
    p = ROOT / "reports/phase1-report.md"
    p.write_text("\n".join(out), encoding="utf-8")
    print(f"report written: {p.relative_to(ROOT)}")

if __name__ == "__main__":
    main()
