#!/usr/bin/env python3
"""Block secrets from being written into files (Claude Code PreToolUse hook) and scan folders.

Hook mode (default): reads the hook JSON on stdin. Looks at the text an agent is about to write
(Write, Edit, MultiEdit) or run (Bash). Exit 2 plus a message on stderr blocks the call.
Scan mode: `secrets-guard.py --scan PATH...` walks files and exits 1 if any look like secrets.
It prints the file, line and pattern name only, never the secret.

Stdlib only. Deterministic. Linear-time patterns.
Limits: this is a tripwire for common key formats, not a guarantee. A secret in an odd format
passes. Keep real secrets in environment variables or a password manager.
Override: DAEDALUS_SECRETS_GUARD_OFF=1 in the environment of the process that launched the tool.
A malformed hook payload fails open (exit 0, warning on stderr) so a bug cannot lock the user out.
"""
import json
import os
import re
import sys

PATTERNS = [
    ("aws-access-key", re.compile(r"\b(AKIA|ASIA)[0-9A-Z]{16}\b")),
    ("github-token", re.compile(r"\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b")),
    ("github-fine-grained", re.compile(r"\bgithub_pat_[A-Za-z0-9_]{40,}\b")),
    ("anthropic-key", re.compile(r"\bsk-ant-[A-Za-z0-9_\-]{20,}\b")),
    ("openai-style-key", re.compile(r"\bsk-[A-Za-z0-9]{32,}\b")),
    ("slack-token", re.compile(r"\bxox[abprs]-[A-Za-z0-9\-]{10,}\b")),
    ("google-api-key", re.compile(r"\bAIza[0-9A-Za-z_\-]{35}\b")),
    ("private-key-block", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("generic-assignment", re.compile(
        r"""(?i)(?<![A-Za-z0-9])(api[_-]?key|secret|token|passwd|password|auth)[a-z0-9_]*["']?\s*[:=]\s*["']?([A-Za-z0-9_\-+/=.]{20,})""")),
]
PLACEHOLDER = re.compile(r"(?i)(example|placeholder|your[_-]|xxxx|changeme|dummy|redacted|<[^>]*>|\$\{|\$\()")
ENV_NAME = re.compile(r"(^|/)\.env(\.[A-Za-z0-9_-]+)?$")
ENV_OK = re.compile(r"\.env\.(example|sample|template)$")
SKIP_DIRS = {".git", "node_modules", ".venv", "venv", "__pycache__", "dist", "build"}
MAX_FILE = 1_000_000
MAX_TEXT = 2_000_000


def find(text):
    """Return a list of (line_number, pattern_name) for secret-like text."""
    hits = []
    for n, line in enumerate(text.splitlines(), 1):
        if len(line) > 5000:
            line = line[:5000]
        for name, rx in PATTERNS:
            m = rx.search(line)
            if not m:
                continue
            if name == "generic-assignment":
                value = m.group(2)
                if PLACEHOLDER.search(m.group(0)) or value.lower() in ("none", "null", "true", "false"):
                    continue
                if re.fullmatch(r"[a-z_.]+", value):  # a plain identifier, not a key
                    continue
            elif PLACEHOLDER.search(m.group(0)):
                continue
            hits.append((n, name))
            break
    return hits


def env_file_hits(path, text):
    """In a real .env file, any non-trivial assignment is a secret."""
    if not path or not ENV_NAME.search(path.replace("\\", "/")) or ENV_OK.search(path):
        return []
    hits = []
    for n, line in enumerate(text.splitlines(), 1):
        m = re.match(r"\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=\s*(\S{8,})", line)
        if m and not PLACEHOLDER.search(line):
            hits.append((n, "env-file-value"))
    return hits


def hook():
    if os.environ.get("DAEDALUS_SECRETS_GUARD_OFF") == "1":
        return 0
    try:
        data = json.load(sys.stdin)
        tool = data.get("tool_name", "")
        ti = data.get("tool_input") or {}
        path = ti.get("file_path", "") or ""
        chunks = []
        if tool == "Write":
            chunks.append(ti.get("content", ""))
        elif tool == "Edit":
            chunks.append(ti.get("new_string", ""))
        elif tool == "MultiEdit":
            chunks.extend(e.get("new_string", "") for e in ti.get("edits", []) if isinstance(e, dict))
        elif tool == "Bash":
            chunks.append(ti.get("command", ""))
        text = "\n".join(c for c in chunks if isinstance(c, str))[:MAX_TEXT]
    except Exception as exc:  # fail open
        sys.stderr.write("secrets-guard: could not read the hook payload (%s); not blocking.\n" % exc)
        return 0
    hits = find(text) + (env_file_hits(path, text) if tool in ("Write", "Edit", "MultiEdit") else [])
    if not hits:
        return 0
    kinds = sorted({k for _, k in hits})
    sys.stderr.write(
        "BLOCKED by secrets-guard: the text looks like it contains a secret (%s). "
        "Do not write keys, tokens or passwords into files. Use an environment variable and "
        "tell the user to set it. If this is a false positive, ask the user to confirm.\n" % ", ".join(kinds))
    return 2


def scan(paths):
    found = 0
    for base in paths:
        files = []
        if os.path.isfile(base):
            files = [base]
        else:
            for dirpath, dirnames, filenames in os.walk(base):
                dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
                files.extend(os.path.join(dirpath, f) for f in filenames)
        for f in sorted(files):
            try:
                if os.path.getsize(f) > MAX_FILE:
                    continue
                with open(f, "rb") as fh:
                    raw = fh.read()
                if b"\0" in raw[:2048]:
                    continue
                text = raw.decode("utf-8", errors="replace")
            except OSError:
                continue
            for n, kind in find(text) + env_file_hits(f, text):
                print("secret-like: %s:%d (%s)" % (f, n, kind))
                found += 1
    print("secrets-guard scan: %s" % ("%d finding(s)" % found if found else "clean"))
    return 1 if found else 0


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--scan":
        sys.exit(scan(sys.argv[2:] or ["."]))
    sys.exit(hook())
