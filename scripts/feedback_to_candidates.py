#!/usr/bin/env python3
"""Turn a user-feedback file into pending experience candidates + counterexample notes.

Never promotes anything to active and never edits knowledge/experience-registry.json.
Usage: python scripts/feedback_to_candidates.py <feedback.json> --out <result.json>
"""
import argparse, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main():
    p = argparse.ArgumentParser()
    p.add_argument("feedback")
    p.add_argument("--out", required=True)
    a = p.parse_args()
    try:
        data = json.loads(Path(a.feedback).read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        print(f"ERROR: invalid JSON in {a.feedback}: {exc}", file=sys.stderr)
        sys.exit(1)
    if isinstance(data, list):
        items = data
    elif isinstance(data, dict):
        items = data.get("items")
        if items is None:
            print("ERROR: feedback object has no 'items' field", file=sys.stderr)
            sys.exit(1)
        if not isinstance(items, list):
            print("ERROR: 'items' must be a JSON array", file=sys.stderr)
            sys.exit(1)
    else:
        print("ERROR: feedback input must be a JSON array or object", file=sys.stderr)
        sys.exit(1)
    if not all(isinstance(it, dict) for it in items):
        print("ERROR: every feedback item must be a JSON object", file=sys.stderr)
        sys.exit(1)
    candidates, counterexamples, need_review = [], [], []
    for it in items:
        fb_id = it.get("id")
        accepted = it.get("user_accepted")
        if accepted is None:
            need_review.append(fb_id)
            continue
        entry = {
            "source_feedback": fb_id,
            "novel_id": it.get("novel_id"),
            "chapter_id": it.get("chapter_id"),
            "version": it.get("version"),
            "user_opinion": it.get("user_opinion"),
            "revision_plan": it.get("revision_plan"),
            "problem_category": it.get("problem_category"),
            "layer": "PROJECT",
        }
        if accepted is True:
            entry.update({
                "id": f"PEND-{fb_id}",
                "status": "pending",
                "confidence": None,
                "scope_upgrade": "not_allowed_without_user_approval",
                "approval_required": True,
                "proposed_card": (it.get("proposed_technique") or it.get("revision_plan")) if it.get("proposed_technique") else None,
            })
            candidates.append(entry)
        else:
            entry.update({
                "id": f"CE-{fb_id}",
                "status": "counterexample_only",
                "promote": False,
                "note": "用户拒绝的修改只记反面案例，不生成可推广经验",
            })
            counterexamples.append(entry)
    out = {
        "schema_version": "1.0",
        "source": str(a.feedback),
        "approval_required": True,
        "registry_modified": False,
        "summary": {
            "total": len(items),
            "candidates_pending": len(candidates),
            "counterexamples": len(counterexamples),
            "need_review": len(need_review),
        },
        "candidates": candidates,
        "counterexamples": counterexamples,
        "need_review": need_review,
        "policy": "候选经验状态一律 pending、confidence 一律 null，必须经用户批准后才能写入正式知识库",
    }
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(out["summary"], ensure_ascii=False))
    sys.exit(0)


if __name__ == "__main__":
    main()
