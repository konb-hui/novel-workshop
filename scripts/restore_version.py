#!/usr/bin/env python3
"""Access and restore an archived chapter version (never deletes anything).

Default mode: verify the archive entry is readable and print a summary.
  python scripts/restore_version.py --chapter PROLOGUE --version 36
  python scripts/restore_version.py --chapter PROLOGUE --version 36 --out <path>
  python scripts/restore_version.py --chapter PROLOGUE --version 36 --apply
--out writes the restored text to a separate file.
--apply backs up the current prose to novel/历史版本/<ID>/v<current>_pre-restore.md
        (if not already present) and then replaces the current prose, updating manifest.
"""
import argparse, hashlib, json, re, shutil, sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "novel" / "manifest.json"
WORD_RE = re.compile(r"[\u4e00-\u9fff]")


def count_words(text):
    return len(WORD_RE.findall(text))


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def find_chapter(manifest, chapter_id):
    for vol in manifest["volumes"]:
        for ch in vol["chapters"]:
            if ch["id"] == chapter_id:
                return ch
    return None


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--chapter", required=True)
    p.add_argument("--version", type=int, required=True)
    p.add_argument("--out", default=None)
    p.add_argument("--apply", action="store_true")
    a = p.parse_args()

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    ch = find_chapter(manifest, a.chapter)
    if not ch:
        print(f"ERROR: chapter {a.chapter} not in manifest", file=sys.stderr)
        sys.exit(1)
    entry = next((h for h in ch.get("history", []) if h.get("version") == a.version), None)
    if not entry:
        print(f"ERROR: version {a.version} not listed for {a.chapter}", file=sys.stderr)
        sys.exit(1)
    archive = ROOT / entry["file"]
    if not archive.exists():
        print(f"ERROR: archive file missing: {entry['file']}", file=sys.stderr)
        sys.exit(1)
    raw = archive.read_bytes()
    text = raw.decode("utf-8")
    result = {
        "chapter_id": a.chapter,
        "requested_version": a.version,
        "archive_file": entry["file"],
        "archive_sha256": sha(archive),
        "word_count": count_words(text),
        "current_version": ch.get("current_version"),
    }
    if a.out:
        out = Path(a.out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(raw)
        result["restored_copy"] = str(out)
        result["copy_sha256"] = sha(out)
        result["copy_matches_archive"] = result["archive_sha256"] == result["copy_sha256"]
    if a.apply:
        if a.version == ch.get("current_version"):
            print("ERROR: version is already current", file=sys.stderr)
            sys.exit(1)
        cur_file = ROOT / ch["file"]
        cur_ver = ch.get("current_version")
        backup_rel = f"novel/历史版本/{a.chapter}/v{cur_ver:02d}_pre-restore-{datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')}.md"
        backup = ROOT / backup_rel
        backup.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(cur_file, backup)
        cur_file.write_bytes(raw)
        ch.setdefault("history", []).append({
            "version": cur_ver,
            "file": backup_rel,
            "created_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "source": "pre_restore_backup",
        })
        ch["current_version"] = a.version
        ch["word_count"] = count_words(text)
        ch["last_modified"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        ch["review_status"] = "pending"
        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        result["applied"] = True
        result["backup_of_previous"] = backup_rel
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
