"""Starts the real app in a folder, with a release from a file in place of GitHub.  run_with_release.py FOLDER RELEASE.zip"""
import json
import runpy
import sys
from pathlib import Path

root, release = Path(sys.argv[1]), Path(sys.argv[2])
sys.path.insert(0, str(root / "app"))
import update  # noqa: E402

update.fetch = lambda url, most: json.dumps({"tag_name": "v0.3.0", "body": "Better roses.\n<img src=x onerror=alert(1)>"}).encode() if url.endswith("/latest") else release.read_bytes()
sys.argv = [str(root / "app" / "__main__.py"), "--no-open"]
runpy.run_path(sys.argv[0], run_name="__main__")
