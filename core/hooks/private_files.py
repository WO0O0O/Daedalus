#!/usr/bin/env python3
"""Keep AI tools away from files that usually hold passwords or keys, and from anything the user lists.

It runs before a tool call, as a hook in Claude Code (.claude/settings.json) and in Antigravity CLI (.agents/hooks.json).
The browser app uses it too. Opening or changing such a file is refused. A command asks, when the check can see the name.
The user's own list: me/config/off-limits.txt, one file or folder a line (* and ? work). Lines that start with # are notes.

Limits: it goes by name and place, not by content. A script that opens a file can still reach one, and a search through
a whole folder can show lines from a key file. If this hook cannot run, or takes too long, the tool carries on without it.
Standard library only (Python 3.8+).
"""
import fnmatch
import glob
import itertools
import json
import os
import re
import shlex
import sys
import unicodedata

LIST = os.path.join("me", "config", "off-limits.txt")
CHATS = os.path.join("me", "chats")        # saved by the browser app
COPY = os.path.join(".update", "copy")      # me/ as it was before an update, with the chats in it
NAMES = re.compile(r"\.env(\..+)?|.+\.env|.+\.(pem|p12|pfx|ppk|jks|keystore|kdbx?|keychain|keychain-db)|id_(rsa|dsa|ecdsa|ed25519)(_sk)?"
                   r"|\.(netrc|pgpass|npmrc|pypirc|git-credentials|htpasswd)|credentials\.json|(service[-_]?account|client[-_]secret).*\.json", re.I)
FINE = re.compile(r".*\.(example|sample|template)", re.I)
FOLDERS = {".ssh", ".aws", ".gnupg", ".kube", ".azure"}
READS, LISTED, BROKEN = "It may hold passwords or keys", "It is on your off-limits list", "Your off-limits list cannot be read, so everything in me/ is closed"
PLACES = {"path", "file_path", "notebook_path", "absolutepath", "targetfile", "searchpath", "directorypath", "searchdirectory"}
CHANGES = {"Write", "Edit", "MultiEdit", "NotebookEdit", "write_file", "edit_file"}
# These can go through a whole folder. A grep at the end of a pipe only reads what it is given.
TOOLS = re.compile(r"(?:^|[\s;|&(`'\"])(?:[^\s'\"]*/)?(rg|ag|ack|grep|egrep|fgrep|find|tar|zip|cp|rsync)(?=\s|$)")
STDIN = re.compile(r"\|\s*grep(\s+-[ivcoEFwxn]+)*\s+('[^']*'|\"[^\"$`]*\"|[\w.]+)\s*(?=\||$)")
WORDS = 4000        # more than this in one command is not checked word by word: it asks


def same(path):
    """One spelling for a path. Macs ignore capitals, and can store an accent in two ways."""
    return unicodedata.normalize("NFC", str(path)).lower()


def at(path, *bases):
    """The full path, seen from each folder it could start in."""
    path = os.path.expanduser(os.path.expandvars(str(path)))
    return [os.path.normpath(os.path.join(b, path)) for b in dict.fromkeys(bases) if b]


def mine(root):
    """What is closed by place, as [(full path, name, why)]: the saved chats, the copy from before an update, and the user's own list. If the list cannot be read, all of me/ is closed."""
    saved = [(same(os.path.realpath(os.path.join(root, p))), p, "It could also read your saved chats") for p in (CHATS, COPY) if os.path.isdir(os.path.join(root, p))]
    try:
        with open(os.path.join(root, LIST), encoding="utf-8-sig", errors="replace") as f:
            text = f.read()
        if "\0" in text:
            raise ValueError("not plain text")
        lines = [x.strip().rstrip("/") for x in text.splitlines()]
        return saved + [(same(os.path.realpath(p)), x, LISTED) for x in lines if x and not x.startswith("#") for p in at(x, root)]
    except FileNotFoundError:
        return saved
    except (OSError, ValueError):       # ValueError: not plain text, such as UTF-16
        return saved + [(same(os.path.realpath(os.path.join(root, "me"))), "me", BROKEN)]


def is_key(path):
    """A .key file is a secret, unless it is a Keynote presentation (a zip file or a folder)."""
    if os.path.isdir(path):
        return False
    if not os.path.isfile(path):        # not there yet, or a pipe that would never answer
        return True
    try:
        with open(path, "rb") as f:
            return f.read(2) != b"PK"
    except OSError:
        return True


def inside(path, off):
    return fnmatch.fnmatchcase(path, off) or fnmatch.fnmatchcase(path, off + "/*") if re.search(r"[*?]", off) else (path + os.sep).startswith(off + os.sep)


def why(path, root, listed=None, cwd=None):
    """Why this path is off limits, or "". Links are followed."""
    listed = mine(root) if listed is None else listed
    try:
        for full in at(path, root, cwd):
            real = os.path.realpath(full)
            for p in {full, real}:
                parts = re.split(r"[/\\]", p)
                name = parts[-1]
                if NAMES.fullmatch(name) and not FINE.fullmatch(name) or name.lower().endswith(".key") and is_key(p) or FOLDERS & {x.lower() for x in parts}:
                    return READS
                for off, _, reason in listed:
                    if inside(same(p), off):
                        return reason
    except (OSError, ValueError):
        return "It cannot be checked"
    return ""


def in_command(command, root, cwd=None):
    """(the first thing in a command that looks off limits, why), or ("", "")."""
    command, listed = str(command), mine(root)
    words = [w for w in dict.fromkeys(re.split(r"[\\\s'\"`;|&<>()={},]+", command)) if w.strip("@./")]
    if len(words) > WORDS:
        return "a very long command", "It is too long to check"
    said = why(cwd, root, listed) if cwd else ""
    if said:
        return cwd, said
    # "cd me" and then "cat diary/a.md": look from every folder the command moves to
    moves = [p for w in re.findall(r"(?:\bcd|\bpushd|\b(?:git|make|tar)\b[^;|&]*?\s-C)\s+['\"]?([^\s'\";|&]+)", command)[:20] for p in at(w, root, cwd)]
    for w in words:
        w = w.lstrip("@")
        for place in [cwd] + moves:
            said = why(w, root, listed, place)
            if said:
                return w, said
        if re.search(r"[*?\[]", w):      # what the wildcard stands for right now
            if "**" in w and covers(at(w.split("**")[0] or ".", root, cwd, *moves), listed):
                return w, "It covers something that is closed"
            hits = [h for p in at(w, root, cwd, *moves) for h in itertools.islice(glob.iglob(p), WORDS)]
            if len(hits) >= WORDS:
                return w, "It names too many files to check"
            for h in hits:
                said = why(h, root, listed)
                if said:
                    return w, said
        if any(same(p) == same(os.path.join(root, LIST)) for p in at(w, root, cwd, *moves)):
            return w, "It is the off-limits list itself"
    bare = same(re.sub(r"[\\'\"]", "", os.path.expandvars(command)))        # names with spaces in them
    for off, wrote, reason in listed:
        if " " in wrote and (same(wrote) in bare or off in bare or " " in os.path.basename(off) and os.path.basename(off) in bare):
            return wrote, reason
    found = covers(searched(command, list(dict.fromkeys([root, cwd or root] + moves))), listed) if listed else None
    return found or ("", "")


def searched(command, start):
    """The folders that a search or copy could go through. Only the plainest forms are narrowed. The rest count as everything."""
    try:
        parts = shlex.split(command)
        if len(parts) == 3 and re.fullmatch(r"(.*/)?(ba|z)?sh", parts[0]) and re.fullmatch(r"-l?c", parts[1]):
            command = parts[2]
    except ValueError:
        parts = []
    command = STDIN.sub("", command)
    if not TOOLS.search(command):
        return []
    named = [p for w in re.split(r"[\\\s'\"`;|&<>()={},]+", command) if w for p in at(w, *start) if os.path.exists(p)]
    if not re.search(r"[;|&<>$`*?\[\]{}()\\\n]", command):
        try:
            words = shlex.split(command)
        except ValueError:
            return start + named
        tool, rest = os.path.basename(words[0]), [w for w in words[1:] if not re.fullmatch(r"-[nrRilwHhcoFEs]+", w)]
        paths = [[p for p in at(w, *start) if os.path.exists(p)] for w in rest[1:]]
        if tool in ("rg", "grep") and paths and all(paths) and not any(w.startswith("-") for w in rest):
            return [p for some in paths for p in some]
        if tool in ("cp", "find") and named:
            return named
    return start + named


def covers(folders, listed):
    """Is something on the list inside one of these folders?"""
    real = [same(os.path.realpath(b)) for b in folders if not os.path.isfile(b)]
    for off, wrote, reason in listed:
        fixed = re.split(r"[*?]", off)[0]
        if any(fixed.startswith(b.rstrip(os.sep) + os.sep) or fixed != off and (b + os.sep).startswith(fixed) for b in real):
            return wrote, reason + ", and this covers it"
    return None


def spread(pattern):
    """a.{pem,key} as a.pem and a.key."""
    out, done = [pattern], []
    while out and len(done) < 200:
        p = out.pop()
        m = re.search(r"\{([^{}]*)\}", p)
        if m:
            out += [p[:m.start()] + x + p[m.end():] for x in m.group(1).split(",")[:50]]
        else:
            done.append(p)
    return done


def in_search(place, pattern, root, cwd=None):
    """What a search through files would open: (what, why, "deny" or "ask"), or None."""
    listed, bases, starts = mine(root), at(place or ".", cwd or root), []
    for p in [x for y in re.split(r"[\s,](?![^{]*\})", pattern or "") for x in spread(y) if x and not x.startswith("!")]:
        name = os.path.basename(p)
        if any(NAMES.fullmatch(n) and not FINE.fullmatch(n) or n.lower().endswith(".key") for n in {re.sub(r"\*+|\?", put, name) for put in ("", "x", ".x")}):
            return p, READS, "deny"
        start = re.split(r"[*?\[]", p)[0].rpartition("/")[0]
        said = why(start, root, listed, bases[0]) if start else ""
        if said:
            return p, said, "deny"
        starts += at(start or ".", bases[0])
    found = covers(starts or bases, listed)
    return found + ("ask",) if found else None


def places(given):
    """Every path that a tool request names."""
    return [v for k, v in given.items() if isinstance(v, str) and v and k.lower() in PLACES]


def judge(tool, given, root, cwd=None):
    """(what, why, "deny" or "ask") for a tool request, or None."""
    for p in places(given):
        said = why(p, root, None, cwd)
        if said:
            return p, said, "deny"
        if tool in CHANGES and any(same(os.path.realpath(x)) == same(os.path.realpath(os.path.join(root, LIST))) for x in at(p, root, cwd)):
            return p, "It is the off-limits list itself", "ask"
    command = given.get("CommandLine") or given.get("command")
    if command:
        word, said = in_command(command, root, given.get("Cwd") or cwd)
        return (word, said, "ask") if said else None
    if tool in ("Grep", "grep_search", "codebase_search"):
        return in_search((places(given) or [""])[0], str(given.get("glob") or given.get("Includes") or ""), root, cwd)
    return None


def hook():
    try:
        d = json.load(sys.stdin)
        agy = d.get("toolCall")
        tool, given = (agy.get("name"), agy.get("args")) if agy else (d.get("tool_name"), d.get("tool_input"))
        root = os.environ.get("CLAUDE_PROJECT_DIR") or (d.get("workspacePaths") or [""])[0] or d.get("cwd") or os.getcwd()
        found = judge(tool, given or {}, root, d.get("cwd"))
    except Exception as e:      # say so and carry on: a mistake here must not lock the user out
        sys.stderr.write("private-files: could not read the request (%s); not blocking.\n" % e)
        return 0
    if found:
        what, said, choice = found
        text = "Off limits: %s. %s." % (what, said) + (" Do not look for another way to read it. Tell the user, and go on without it." if choice == "deny" else "")
        if agy:
            print(json.dumps({"decision": "force_ask" if choice == "ask" else "deny", "reason": text}))
        else:
            print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": choice, "permissionDecisionReason": text}}))
    elif agy:
        print("{}")
    return 0


if __name__ == "__main__":
    sys.exit(hook())
