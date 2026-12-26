#!/usr/bin/env python3
"""Validate relative references in Markdown and experience card frontmatter."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINK = re.compile(r"(?<!!)\[[^\]]*\]\(([^)]+)\)")
FM = re.compile(r"^---\n(.*?)\n---\n", re.S)
CARD_ID = re.compile(r"^[A-Z]+-[0-9]{3}$")

def main():
    issues = []
    for md in ROOT.rglob("*.md"):
        if ".git" in md.parts:
            continue
        text = md.read_text(encoding="utf-8-sig")
        for target in LINK.findall(text):
            if target.startswith(("http://", "https://", "#", "mailto:")):
                continue
            rel = target.split("#")[0].strip()
            if not rel:
                continue
            if not (md.parent / rel).exists():
                issues.append({"type": "broken_link", "file": str(md.relative_to(ROOT)), "target": target})
    reg = json.loads((ROOT / "knowledge/experience-registry.json").read_text(encoding="utf-8"))
    ids = [c["id"] for c in reg["cards"]]
    if len(ids) != len(set(ids)):
        issues.append({"type": "duplicate_card_id", "detail": "experience-registry.json"})
    for c in reg["cards"]:
        if not CARD_ID.match(c["id"]):
            issues.append({"type": "bad_card_id", "detail": c["id"]})
        if c["confidence"] is not None and c["status"] == "pending":
            issues.append({"type": "fake_confidence", "detail": c["id"]})
        if c["scope"]["level"] not in ("GLOBAL", "GENRE", "PROJECT", "USER"):
            issues.append({"type": "bad_layer", "detail": c["id"]})
        f = ROOT / c["file"]
        if not f.exists():
            issues.append({"type": "missing_card_file", "detail": c["file"]})
        else:
            m = FM.match(f.read_text(encoding="utf-8-sig"))
            if not m:
                issues.append({"type": "missing_frontmatter", "detail": c["file"]})
    for schema in (ROOT / "schemas").glob("*.json"):
        json.loads(schema.read_text(encoding="utf-8"))
    print(json.dumps({"ok": not issues, "issues": issues[:50], "issue_count": len(issues)}, ensure_ascii=False, indent=2))
    sys.exit(0 if not issues else 1)

if __name__ == "__main__":
    main()
