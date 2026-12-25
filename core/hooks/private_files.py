#!/usr/bin/env python3
"""Keep AI tools away from files that usually hold passwords or keys, and from anything the user lists.

It runs before a tool call, as a hook in Claude Code (.claude/settings.json) and in Antigravity CLI (.agents/hooks.json).
The browser app uses `why` too. Opening or changing such a file is refused. A command that names one always asks.
The user's own list: me/config/off-limits.txt, one file or folder a line. Lines that start with # are notes.

Limits: it goes by name and place, not by content. A search through a whole folder, or a script that opens a file, can
still reach one. If this hook cannot run, the tool carries on without it. Standard library only (Python 3.8+).
"""
import json
import os
import re
import sys

LIST = os.path.join("me", "config", "off-limits.txt")
NAMES = re.compile(r"\.env(\..+)?|.+\.env|.+\.(pem|p12|pfx|ppk|jks|keystore|kdbx?|keychain|keychain-db)|id_(rsa|dsa|ecdsa|ed25519)(_sk)?"
                   r"|\.(netrc|pgpass|npmrc|pypirc|git-credentials|htpasswd)|credentials\.json|(service[-_]?account|client[-_]secret).*\.json", re.I)
FINE = re.compile(r".*\.(example|sample|template)", re.I)
FOLDERS = {".ssh", ".aws", ".gnupg", ".kube", ".azure"}
READS = "It may hold passwords or keys"


def mine(root):
    """The user's own list, as full paths."""
    try:
        with open(os.path.join(root, LIST), encoding="utf-8") as f:
            lines = [x.strip() for x in f]
    except (OSError, UnicodeDecodeError):
        return []
    return [os.path.realpath(os.path.join(root, os.path.expanduser(x))) for x in lines if x and not x.startswith("#")]


def is_key(path):
    """A .key file is a secret, unless it is a Keynote presentation (a zip file or a folder)."""
    if os.path.isdir(path):
        return False
    try:
        with open(path, "rb") as f:
            return f.read(2) != b"PK"
    except OSError:
        return True


def why(path, root, listed=None):
    """Why this path is off limits, or "". Links are followed."""
    full = os.path.normpath(os.path.join(root, os.path.expanduser(str(path))))
    try:
        real = os.path.realpath(full)
    except (OSError, ValueError):
        return "It cannot be checked"
    for p in {full, real}:
        parts = re.split(r"[/\\]", p)
        name = parts[-1]
        if NAMES.fullmatch(name) and not FINE.fullmatch(name) or name.lower().endswith(".key") and is_key(p) or FOLDERS & {x.lower() for x in parts}:
            return READS
    for off in mine(root) if listed is None else listed:
        if (real + os.sep).lower().startswith((off + os.sep).lower()):
            return "It is on your off-limits list"
    return ""


def in_command(command, root):
    """The first thing in a command that looks like an off-limits file, or ""."""
    listed = mine(root)
    for word in dict.fromkeys(re.split(r"[\s'\"`;|&<>()={},]+", str(command))):
        if word and word not in (".", "..", "/") and why(word, root, listed):
            return word
    return ""


def hook():
    try:
        d = json.load(sys.stdin)
        agy = d.get("toolCall")
        given = (agy.get("args") if agy else d.get("tool_input")) or {}
        root = os.environ.get("CLAUDE_PROJECT_DIR") or (d.get("workspacePaths") or [""])[0] or d.get("cwd") or os.getcwd()
        command = given.get("CommandLine") or given.get("command")
        paths = [v for k, v in given.items() if isinstance(v, str) and k.lower() in ("path", "file_path", "notebook_path", "absolutepath", "targetfile", "searchpath", "directorypath")]
        said, word = "", ""
        for p in paths:
            word = p
            said = why(p, root)
            if said:
                break
        choice = "deny"
        if not said and command:
            word = in_command(command, root)
            said, choice = why(word, root) if word else "", "ask"
    except Exception as e:      # say so and carry on: a mistake here must not lock the user out
        sys.stderr.write("private-files: could not read the request (%s); not blocking.\n" % e)
        return 0
    if said:
        text = "Off limits: %s. %s. Do not look for another way to read it. Tell the user, and go on without it." % (word, said)
        if agy:
            print(json.dumps({"decision": "force_ask" if choice == "ask" else "deny", "reason": text}))
        else:
            print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": choice, "permissionDecisionReason": text}}))
    elif agy:
        print("{}")
    return 0


if __name__ == "__main__":
    sys.exit(hook())
