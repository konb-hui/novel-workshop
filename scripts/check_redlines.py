#!/usr/bin/env python3
"""Mechanised first-pass redline detector for Wangchuan volume-1 text.
Machine hits are hints only; final judgement must follow novel/knowledge/redlines.md
and be checked against the current manuscript. Never modifies files.
"""
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RULES = {
    "R1": ("女主不知诅咒 / 前期零「诅咒」", [r"诅咒"]),
    "R2": ("卷一零心动零告白零好感", [r"心动", r"告白", r"喜欢你", r"我爱你", r"好感", r"动心", r"情不自禁"]),
    "R3": ("初雪刀从不染血", [r"初雪.{0,12}血", r"刀刃.{0,8}血", r"刀上.{0,8}血", r"染血", r"滴血"]),
    "R4": ("战力恒定 / 禁抽象变钝", [r"变钝了", r"战力.{0,4}下降", r"刀速.{0,4}慢"]),
    "R5": ("不坠之魂留到第2章 / 与焚忆不混", [r"不坠之魂", r"烧阳寿", r"微损耗.{0,10}诅咒", r"焚忆"]),
    "R6": ("视角名词边界（未锚定专名）", [r"杂魔", r"显魔"]),
}

def scan(text, chapter_id="PROLOGUE"):
    hits = []
    for rid, (label, patterns) in RULES.items():
        for pat in patterns:
            for m in re.finditer(pat, text):
                line_no = text[:m.start()].count("\n") + 1
                excerpt = text.splitlines()[line_no - 1].strip()[:120]
                hits.append({"rule": rid, "label": label, "line": line_no, "match": m.group(0), "excerpt": excerpt})
    # R6 (unanchored proper nouns) applies to PROLOGUE/V1C01 only.
    # R5 is flagged in all chapters: legitimate reveal dialogue (e.g. Grey Uncle in V1C02)
    # must be cleared manually against novel/knowledge/redlines.md.
    if chapter_id not in ("PROLOGUE", "V1C01"):
        hits = [h for h in hits if h["rule"] != "R6"]
    return hits

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--file", help="text to scan; stdin if omitted")
    p.add_argument("--chapter", default="PROLOGUE")
    a = p.parse_args()
    text = Path(a.file).read_text(encoding="utf-8-sig") if a.file else sys.stdin.read()
    hits = scan(text, a.chapter)
    print(json.dumps({"chapter_id": a.chapter, "hit_count": len(hits), "hits": hits,
                      "note": "机检仅为初筛，最终按 novel/knowledge/redlines.md 人工核实"}, ensure_ascii=False, indent=2))
    sys.exit(0 if not hits else 1)

if __name__ == "__main__":
    main()
