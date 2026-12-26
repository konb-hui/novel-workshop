#!/usr/bin/env python3
"""Precheck experience-card conflicts and duplicates.

Cards may declare structured claims:
  "claims": [{"subject": "sentence-length", "proposition": "all-short-sentences", "stance": "require"|"forbid"}]
Two cards with the same subject+proposition and opposite stance conflict.
Same scope level -> unresolved conflict (needs user adjudication).
Different scope level -> scoped coexistence (PROJECT/USER rules take precedence).
This script never resolves or rewrites a card.
"""
import argparse, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_REGISTRY = ROOT / "knowledge" / "experience-registry.json"
DEFAULT_CLAIMS = ROOT / "knowledge" / "experience-claims.json"
DEFAULT_OUT = ROOT / "reports" / "experience-conflicts.json"


def load_cards(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    cards = data.get("cards", data if isinstance(data, list) else [])
    cards = [c for c in cards if isinstance(c, dict)]
    is_default = Path(path).resolve() == DEFAULT_REGISTRY.resolve()
    if is_default and DEFAULT_CLAIMS.exists():
        side = json.loads(DEFAULT_CLAIMS.read_text(encoding="utf-8")).get("claims", {})
        known = {c.get("id") for c in cards}
        for c in cards:
            if c.get("id") in side and not c.get("claims"):
                c["claims"] = side[c["id"]]
        unknown = sorted(set(side) - known)
        if unknown:
            raise SystemExit(f"experience-claims.json references unknown card ids: {unknown}")
    return cards


def scope_label(card):
    scope = card.get("scope") or {}
    level = scope.get("level", "GLOBAL") if isinstance(scope, dict) else "GLOBAL"
    genres = scope.get("genres", []) if isinstance(scope, dict) else []
    return level, genres


def scopes_overlap(a, b):
    la, ga = scope_label(a)
    lb, gb = scope_label(b)
    if la != lb:
        return False, f"scope differs ({la} vs {lb})"
    if la == "GENRE" and ga and gb and not set(ga) & set(gb):
        return False, f"genre differs ({','.join(ga)} vs {','.join(gb)})"
    return True, f"same {la} scope"


def analyze(cards):
    claims = []
    no_claim_ids = []
    for c in cards:
        cs = c.get("claims")
        if not isinstance(cs, list) or not cs:
            no_claim_ids.append(c.get("id"))
            continue
        for cl in cs:
            if isinstance(cl, dict) and cl.get("subject") and cl.get("proposition") and cl.get("stance"):
                claims.append((c, cl))
    conflicts, coexist, duplicates = [], [], []
    for i in range(len(claims)):
        ca, cla = claims[i]
        for j in range(i + 1, len(claims)):
            cb, clb = claims[j]
            if cla["subject"] != clb["subject"] or cla["proposition"] != clb["proposition"]:
                continue
            same_level, reason = scopes_overlap(ca, cb)
            same_stance = cla["stance"] == clb["stance"]
            key = f"{cla['subject']}::{cla['proposition']}"
            entry = {
                "issue": key,
                "cards": [ca.get("id"), cb.get("id")],
                "names": [ca.get("name"), cb.get("name")],
                "stances": [cla["stance"], clb["stance"]],
                "scope": {"a": scope_label(ca)[0], "b": scope_label(cb)[0]},
                "reason": reason,
            }
            if same_stance:
                entry["note"] = "same claim, possible duplicate"
                duplicates.append(entry)
            elif same_level:
                entry["status"] = "conflict_pending_user_adjudication"
                entry["note"] = "互相矛盾；保留两卡原状，提交用户裁决，不自动选择"
                conflicts.append(entry)
            else:
                entry["status"] = "scoped_coexistence"
                entry["note"] = "适用范围不同，可并存；PROJECT/USER 层硬规则优先，不得升格为 GLOBAL"
                coexist.append(entry)
    return {
        "schema_version": "1.0",
        "checked_cards": len(cards),
        "cards_with_claims": len(cards) - len(no_claim_ids),
        "cards_without_claims": len(no_claim_ids),
        "summary": {
            "conflicts": len(conflicts),
            "scoped_coexistence": len(coexist),
            "duplicates": len(duplicates),
        },
        "conflicts": conflicts,
        "scoped_coexistence": coexist,
        "duplicates": duplicates,
        "policy": "只报告，不自动修改、废弃或覆盖任何经验卡；冲突交用户裁决",
    }


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("cards", nargs="?", default=str(DEFAULT_REGISTRY), help="registry or fixture cards JSON")
    p.add_argument("--out", default=None, help="write report JSON to this path")
    p.add_argument("--write-default", action="store_true", help="write default registry report to reports/experience-conflicts.json")
    p.add_argument("--quiet", action="store_true")
    a = p.parse_args()
    report = analyze(load_cards(a.cards))
    out = a.out or (str(DEFAULT_OUT) if a.write_default else None)
    if out:
        Path(out).parent.mkdir(parents=True, exist_ok=True)
        Path(out).write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if not a.quiet:
        print(json.dumps(report["summary"], ensure_ascii=False))
        for c in report["conflicts"]:
            print(f"[CONFLICT-PENDING] {c['cards'][0]} vs {c['cards'][1]} :: {c['issue']} ({c['reason']})")
        for c in report["scoped_coexistence"]:
            print(f"[SCOPED-COEXIST] {c['cards'][0]} vs {c['cards'][1]} :: {c['issue']} ({c['reason']})")
        for d in report["duplicates"]:
            print(f"[DUP] {d['cards'][0]} vs {d['cards'][1]} :: {d['issue']}")
    sys.exit(2 if report["conflicts"] else 0)


if __name__ == "__main__":
    main()
