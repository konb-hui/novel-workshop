#!/usr/bin/env python3
"""Pure Han character counter. Basis: U+4E00-U+9FFF, body only (skips H1 title and metadata lines)."""
import argparse, json, re, sys
from pathlib import Path

HAN = re.compile(r"[\u4e00-\u9fff]")

def count(text: str, body: bool = True) -> int:
    lines = (text or "").split("\n")
    i = 0
    if body and lines and lines[0].startswith("#"):
        i = 1
        while i < len(lines) and not lines[i].strip():
            i += 1
        if i < len(lines) and lines[i].startswith(">"):
            i += 1
    return len(HAN.findall("\n".join(lines[i:])))

def main():
    p = argparse.ArgumentParser(description="Count pure Han characters")
    p.add_argument("--file", help="file path; reads stdin when omitted")
    p.add_argument("--raw", action="store_true", help="count all lines including header")
    p.add_argument("--json", action="store_true", help="print JSON")
    a = p.parse_args()
    text = Path(a.file).read_text(encoding="utf-8-sig") if a.file else sys.stdin.read()
    n = count(text, body=not a.raw)
    print(json.dumps({"basis": "body_pure_han_U+4E00-U+9FFF" if not a.raw else "all_pure_han_U+4E00-U+9FFF", "count": n}, ensure_ascii=False) if a.json else n)

if __name__ == "__main__":
    main()
