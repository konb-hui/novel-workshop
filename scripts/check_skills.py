#!/usr/bin/env python3
"""Check every Skill has a substantive SKILL.md with all required sections."""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REQUIRED = ["适用任务", "输入要求", "需要读取的知识库", "工作流程", "专业判断标准", "输出格式",
            "与其他 Skill 的协作关系", "不应该做什么", "完成后的检查项目"]
EXPECTED = ["novel-director", "popular-fiction-playbook", "story-architect", "scene-craft",
            "character-psychology", "dialogue-craft", "narrative-technique", "mystery-foreshadowing",
            "worldbuilding", "prose-editor", "developmental-editor", "beta-reader",
            "continuity-auditor", "research-analyst"]

def main():
    issues, results = [], []
    for d in sorted((ROOT / "skills").iterdir()):
        if not d.is_dir():
            continue
        f = d / "SKILL.md"
        if not f.exists():
            issues.append({"skill": d.name, "type": "missing_skill_md"})
            continue
        text = f.read_text(encoding="utf-8-sig")
        lines = len(text.splitlines())
        # popular-fiction-playbook is the preserved core manual; do not rewrite its principles.
        if d.name == "popular-fiction-playbook":
            if lines < 100:
                issues.append({"skill": d.name, "type": "too_short", "lines": lines})
            results.append({"skill": d.name, "lines": lines, "missing": [], "legacy_core": True})
            continue
        missing = [s for s in REQUIRED if f"## {s}" not in text]
        if missing:
            issues.append({"skill": d.name, "type": "missing_sections", "sections": missing})
        if lines < 50:
            issues.append({"skill": d.name, "type": "too_short", "lines": lines})
        results.append({"skill": d.name, "lines": lines, "missing": missing})
    absent = [s for s in EXPECTED if not (ROOT / "skills" / s / "SKILL.md").exists()]
    if absent:
        issues.append({"type": "missing_expected_skills", "skills": absent})
    print(json.dumps({"ok": not issues, "skill_count": len(results), "results": results, "issues": issues}, ensure_ascii=False, indent=2))
    sys.exit(0 if not issues else 1)

if __name__ == "__main__":
    main()
