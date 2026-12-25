"""A command in plain words. Worked out here from the command itself, never taken from what the AI says about it.

`explain` returns (lines, sure). sure: every part was understood, and nothing in it changes files outside me/, deletes,
installs, or uses the internet. Only then may the exact command start folded away. When in doubt, it is not sure.
"""
import os
import re
import shlex

READ = {"ls", "cat", "head", "tail", "wc", "sort", "uniq", "grep", "egrep", "fgrep", "rg", "diff", "cut", "file", "stat", "du", "tree", "find", "sed", "nl", "basename", "dirname"}
QUIET = {"echo", "printf", "pwd", "true", "date", "whoami", "sleep", "which", "test", "["}
OURS = {"sync-adapters.py": ("Update Daedalus's own agent files", "Check that your agent files are in order"), "build-team.py": ("Build your team from your answers", ""),
        "inventory-agents.py": ("List your agents and skills", ""), "secrets-guard.py": ("Look for passwords or keys in your files", "")}
GIT = {"status": "Look at which files have changed (git)", "log": "Look at the history of changes (git)", "diff": "Look at what has changed (git)", "show": "Look at one change (git)"}
GIT_ACT = {"push": "Upload files to the internet (git push)", "pull": "Download updates (git pull)", "clone": "Download a project from the internet (git clone)", "commit": "Save a version of the files (git commit)",
           "add": "Mark files to be saved in the next version (git add)", "checkout": "Swap files for another version. Changes can be lost (git checkout)", "reset": "Undo saved work. Changes can be lost (git reset)"}
INSTALL = {"brew", "pip", "pip3", "npm", "npx", "pnpm", "yarn", "apt", "apt-get", "uv", "uvx", "cargo", "gem"}
MOST = 6


def parts(command):
    """[(words, targets of >)] for each step, or None when the shell could do something we do not see."""
    if re.search(r"\$\(|`|<\(|>\(|<<|\\\n|\$\{?[A-Za-z_@*#!-]|[{}]", command):
        return None
    try:
        lex = shlex.shlex(command.replace("\n", " ; "), posix=True, punctuation_chars=";|&<>()")
        lex.whitespace_split, lex.commenters = True, ""
        words = list(lex)
    except ValueError:
        return None
    out, now, to, i = [], [], [], 0
    while i < len(words):
        w = words[i]
        if re.fullmatch(r"[;|&]+", w):
            if w not in (";", "|", "&&", "||", ";;"):
                return None         # a lone & leaves something running
            out.append((now, to))
            now, to = [], []
        elif w in (">", ">>", ">&"):
            if now and now[-1] in ("1", "2"):
                now.pop()
            i += 1
            if i >= len(words):
                return None
            if w == ">&" and not re.fullmatch(r"[12]", words[i]) or w != ">&" and re.fullmatch(r"[;|&<>()]+", words[i]):
                return None
            if w != ">&" and words[i] != "/dev/null":
                to.append(words[i])
        elif re.fullmatch(r"[;|&<>()]+", w):
            return None
        else:
            now.append(w)
        i += 1
    return [(n, t) for n, t in out + [(now, to)] if n or t]


def few(names):
    names = list(dict.fromkeys(names))
    return ", ".join(names[:4]) + (" and %d more" % (len(names) - 4) if len(names) > 4 else "")


def one(words, here):
    """(line or "", sure) for one step."""
    name, rest = os.path.basename(words[0]), words[1:]
    plain, flags = [w for w in rest if not w.startswith("-")], [w for w in rest if w.startswith("-")]
    if words[0] != name and not re.fullmatch(r"(/usr)?/bin/\w+", words[0]):
        return "Run the program %s. The app does not know what it does" % words[0][:80], False
    show = lambda ps: few([here.where(p)[0] or "." for p in ps])        # noqa: E731
    away = any(here.where(p)[1] for p in plain if "/" in p or p.startswith("~") or p == "..")
    mine = lambda ps: all(here.mine(re.split(r"[*?\[]", p)[0] or "x") for p in ps)      # noqa: E731
    if name in QUIET:
        return "", True
    if name == "cd" and len(plain) == 1:
        return "Go to the folder %s" % show(plain), False       # what follows happens there, and we do not follow it
    if name in ("python3", "python"):
        script = os.path.basename(plain[0]) if plain and not (flags and rest[0].startswith("-")) else ""
        if script in OURS and os.path.realpath(os.path.join(str(here.root), plain[0])) == os.path.join(str(here.root), "core/hooks" if script == "secrets-guard.py" else "scripts", script):
            do, check = OURS[script]
            return (check if check and "--check" in flags else do), True
        return "Run a small program%s. The app cannot tell you what it does" % (" from the file " + show(plain[:1]) if script else " that the AI wrote"), False
    if name == "mkdir" and plain and not set(flags) - {"-p"}:
        return "Make %s: %s" % ("a folder" if len(plain) == 1 else "folders", show(plain)), mine(p + "/x" for p in plain)
    if name == "touch" and plain and not flags:
        return "Make empty files: %s" % show(plain), mine(plain)
    if name == "cp" and len(plain) > 1 and not set(flags) - {"-n", "-r", "-R", "-p", "-v"}:
        library = "-n" in flags and all(re.fullmatch(r"core/(library|templates)(/[\w*-]+)*(\.md|\.conf)?", p) for p in plain[:-1])
        return "Copy %s into %s" % (show(plain[:-1]), show(plain[-1:])), library and mine([plain[-1] + "/x"])
    if name == "mv" and len(plain) > 1:
        return "Move or rename %s to %s" % (show(plain[:-1]), show(plain[-1:])), False
    if name in ("rm", "rmdir", "unlink", "trash"):
        return "Delete %s%s" % (show(plain) or "files", "" if name == "trash" else ". This cannot be undone"), False
    if name == "git":
        act = plain[0] if plain else ""
        if act in GIT and not flags and rest[0] == act or act in GIT and set(flags) <= {"--short", "-s", "--oneline", "--stat"} and rest[0] == act:
            return GIT[act], True
        return GIT_ACT.get(act, "Run git, a tool that keeps versions of files: %s" % " ".join(rest)[:80]), False
    if name in ("curl", "wget"):
        host = re.search(r"https?://([^/\s:@]+)(?=[/:\s]|$)", " ".join(plain))
        return "Use the internet: %s" % (host.group(1) if host else "address not clear"), False
    if name in INSTALL:
        return "Install or run software with %s" % name, False
    if name == "sudo":
        return "Run something with full control of this computer", False
    if name in READ:
        away = away or any("/" in f or "~" in f for f in flags)
        if name == "find" and any(re.match(r"-(exec|ok|delete|fprint|fls)", f) for f in flags) or name == "sed" and not (flags == ["-n"] and plain and re.fullmatch(r"(\d+|\$)(,(\d+|\$))?p", plain[0])) \
                or name == "sort" and any(re.match(r"-\w*o|--output|--compress", f) for f in flags) or name == "rg" and any(f.startswith("--pre") for f in flags) or name == "tree" and "-o" in flags or name == "uniq" and len(plain) > 1:
            return "Run %s in a way that can change files" % name, False
        if name in ("ls", "find", "tree", "du"):
            spots = plain[:1] if name == "find" else plain
            return "Look at what is in %s" % (show(spots) if spots and spots != ["."] else "your Daedalus folder"), not away
        seek = "grep" in name or name == "rg"
        given = seek and any(re.match(r"-\w*[ef]|--regexp|--file", f) for f in flags)       # then the first word is a file too
        files = plain[1:] if (seek or name == "sed") and not given else [p for p in plain if not p.isdigit()]
        if seek and not files and (name == "rg" or any(re.match(r"-\w*[rR]|--recursive", f) for f in flags)):
            return "Search everything in your Daedalus folder", True
        return ("Search in %s" if seek else "Read %s") % show(files) if files else "", not away
    return "Run %s. The app does not know what this does" % name[:60], False


def card(command, here, moved=False):
    """What the approval card says about a command: title, note, list of steps, and whether the exact command starts open.
    moved: it does not start in the Daedalus folder, so the short paths here could mean something else."""
    from describe import visible        # here, because describe uses this file
    lines, sure = explain(command, here)
    lines, sure = [visible(x) for x in lines], sure and visible(command) == command     # hidden characters: always show the command
    first, _, more = lines[0].partition(". ")
    title = "Do these %d things?" % len(lines) if len(lines) > 1 else first + "?"
    note = " ".join(x.rstrip(".") + "." for x in (more if len(lines) == 1 else "", "It may start in another folder, so check the command" if moved else "", "It runs on this computer, as you") if x)
    return {"title": title, "note": note, "plain": lines if len(lines) > 1 else [], "open": moved or not sure}


def explain(command, here):
    """(what it does, line by line; is every part understood and harmless?)"""
    command = str(command).strip()
    m = re.fullmatch(r"(?:/bin/)?(?:ba|z)?sh -l?c (.+)", command, re.S)
    if m:       # Codex wraps every command like this
        try:
            inner = shlex.split(m.group(1))
        except ValueError:
            inner = []
        command = inner[0] if len(inner) == 1 else command
    steps = parts(command) if len(command) < 4000 else None
    if not steps:
        long_ = command.count("\n") > 3 or len(command) > 400
        return ["Run a %scommand that the app cannot put into plain words" % ("long " if long_ else "")], False
    lines, sure = [], True
    for words, to in steps:
        line, ok = one(words, here) if words else ("", True)
        lines += [line] if line else []
        sure = sure and ok
        if to:
            lines.append("Write to %s" % few([here.where(p)[0] for p in to]))
            sure = sure and all(here.mine(p) for p in to)
    lines = list(dict.fromkeys(lines)) or ["Show a line of text"]
    return lines[:MOST] + (["And %d more steps" % (len(lines) - MOST)] if len(lines) > MOST else []), sure and len(lines) <= MOST
