#!/usr/bin/env python3
"""Keep core/files.txt, the list of the template's own files. The updater uses it to tell them from yours.

  python3 scripts/list-files.py           write the list
  python3 scripts/list-files.py --check   exit 1 if it is not right
  python3 scripts/list-files.py --release also check that VERSION and CHANGELOG.md are ready for a release
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIST = ROOT / "core" / "files.txt"


def main():
    out = subprocess.run(["git", "-c", "core.quotePath=false", "ls-files", "-co", "--exclude-standard"], cwd=str(ROOT), stdout=subprocess.PIPE, check=True).stdout.decode("utf-8")
    names = sorted({x for x in out.splitlines() if (ROOT / x).is_file()} | {"core/files.txt"})
    bad = [x for x in names if not all(re.fullmatch(r"[A-Za-z0-9._ -]*[A-Za-z0-9_-]", p) for p in x.split("/"))]
    if bad:
        print("the updater cannot place these names: " + ", ".join(bad))
        return 1
    text = "\n".join(names) + "\n"
    if len(sys.argv) < 2:
        LIST.write_text(text, encoding="utf-8")
        print("list-files: %d files" % len(names))
        return 0
    if not LIST.is_file() or LIST.read_text(encoding="utf-8") != text:
        print("list-files: core/files.txt is out of date. Run python3 scripts/list-files.py")
        return 1
    if sys.argv[1] == "--release":
        v = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
        if not re.fullmatch(r"\d+\.\d+\.\d+", v) or not re.search(r"^## %s \(\d{4}-\d\d-\d\d\)$" % re.escape(v), (ROOT / "CHANGELOG.md").read_text(encoding="utf-8"), re.M):
            print("list-files: CHANGELOG.md needs a heading like: ## %s (2026-01-31)" % v)
            return 1
        print("list-files: ready. The tag of the release is v%s" % v)
    print("list-files: ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
