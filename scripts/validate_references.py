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
    # Repo-path tokens in code spans of skills/workflows/README must exist on disk.
    CODE = re.compile(r"`([^`\n]+)`")
    PREFIXES = ("skills/", "novel/", "knowledge/", "experience/", "research/", "feedback/",
                "workflows/", "schemas/", "scripts/", "reports/", "tests/", "数据导出/", "经验/")
    SKIP_PARTS = (".git", "历史版本")
    for md in sorted(ROOT.rglob("*.md")):
        if any(p in md.parts for p in SKIP_PARTS) or md.name == "targets":
            continue
        rel_md = str(md.relative_to(ROOT)).replace("\\", "/")
        if rel_md.startswith("novel/设定/历史/") or rel_md.startswith("experience/counterexamples") or rel_md.startswith("experience/deprecated"):
            continue
        text = md.read_text(encoding="utf-8-sig")
        for span in CODE.findall(text):
            tok = span.strip().split(" ")[0].strip()
            if not tok.startswith(PREFIXES):
                continue
            if any(ch in tok for ch in ("<", ">", "*", "{", "}", "|", "…")):
                continue
            if tok.startswith(("novel/正文/", "novel/历史版本/")):
                continue
            p = (ROOT / tok).parent if tok.endswith("/") else (ROOT / tok)
            if not p.exists():
                issues.append({"type": "missing_repo_path", "file": rel_md, "target": tok})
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
    claims_path = ROOT / "knowledge/experience-claims.json"
    if claims_path.exists():
        claims = json.loads(claims_path.read_text(encoding="utf-8")).get("claims", {})
        card_ids = set(ids)
        for cid, items in claims.items():
            if cid not in card_ids:
                issues.append({"type": "unknown_claim_card", "detail": cid})
            if not isinstance(items, list) or not items:
                issues.append({"type": "bad_claims", "detail": cid})
                continue
            for cl in items:
                if not (isinstance(cl, dict) and cl.get("subject") and cl.get("proposition") and cl.get("stance") in ("require", "forbid")):
                    issues.append({"type": "bad_claim_entry", "detail": f"{cid}:{cl}"})
    if not (ROOT / "knowledge/experience-usage-policy.md").exists():
        issues.append({"type": "missing_usage_policy", "detail": "knowledge/experience-usage-policy.md"})
    for schema in (ROOT / "schemas").glob("*.json"):
        json.loads(schema.read_text(encoding="utf-8"))
    print(json.dumps({"ok": not issues, "issues": issues[:50], "issue_count": len(issues)}, ensure_ascii=False, indent=2))
    sys.exit(0 if not issues else 1)

if __name__ == "__main__":
    main()
