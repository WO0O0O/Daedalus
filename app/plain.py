"""A command in plain words. Worked out here from the command itself, never taken from what the AI says about it.

Two separate jobs. `one` finds words for what a step does. `harmless` knows a short list of exact forms, such as `ls me` or
`mkdir -p me/x`, and only when every step is one of them may the exact command start folded away. Anything else, however
safe it looks, starts open. So a gap in the words can never hide a command.
"""
import os
import re
import shlex

QUIET = {"echo", "printf", "pwd", "true", "sleep"}
NUMBERS = ("head", "tail")
OURS = {"sync-adapters.py": ("Update Daedalus's own agent files", "Check that your agent files are in order"), "build-team.py": ("Build your team from your answers", ""),
        "inventory-agents.py": ("List your agents and skills", ""), "secrets-guard.py": ("Look for passwords or keys in your files", "")}
GIT = {"status": "Look at which files have changed (git)", "log": "Look at the history of changes (git)", "diff": "Look at what has changed (git)", "show": "Look at one change (git)"}
GIT_ACT = {"push": "Upload files to the internet (git push)", "pull": "Download updates (git pull)", "clone": "Download a project from the internet (git clone)", "commit": "Save a version of the files (git commit)",
           "add": "Mark files to be saved in the next version (git add)", "checkout": "Swap files for another version. Changes can be lost (git checkout)", "reset": "Undo saved work. Changes can be lost (git reset)"}
INSTALL = {"brew", "pip", "pip3", "npm", "npx", "pnpm", "yarn", "apt", "apt-get", "uv", "uvx", "cargo", "gem"}
MOST = 6


def parts(command):
    """[(words, targets of >)] for each step, or None when the shell could do something we do not see."""
    if re.search(r"\$\(|`|<\(|>\(|<<|\\\n|\$(?!\?)|[{}]|[\x00-\x08\x0b-\x1f\x7f]", command):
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
                to.append((w, words[i]))
        elif re.fullmatch(r"[;|&<>()]+", w):
            return None
        else:
            now.append(w)
        i += 1
    return [(n, t) for n, t in out + [(now, to)] if n or t]


PATH = re.compile(r"\.|(?:\./)?[A-Za-z0-9_][\w.-]*(?:/[A-Za-z0-9_][\w.-]*)*/?")      # no wildcards, no .., no ~, nothing hidden
WORD = re.compile(r"(?!=)[\w .,:%+/=-]*(\$\?)?")
TAKES = {"ls": r"-[lah1AFtrRd]+", "cat": r"-n", "head": r"-\d+|-n|-c", "tail": r"-\d+|-n|-c", "wc": r"-[lwc]+", "sort": r"-[nru]+", "uniq": r"-c",
         "grep": r"-[rniloEFhHwvcm]+|-[ABC]\d+|-m\d+", "mkdir": r"-p"}
RUNS = (["scripts/sync-adapters.py"], ["scripts/sync-adapters.py", "--check"], ["scripts/build-team.py", "me/config/setup.json"], ["scripts/inventory-agents.py"])


def harmless(words, to, here, piped):
    """Is this step exactly one of the few forms that may be folded away?"""
    if to or not words:
        return False
    name, rest = words[0], words[1:]
    inside = lambda p: bool(PATH.fullmatch(p)) and not here.where(p)[1]      # noqa: E731     (links are followed)
    if name in ("echo", "pwd", "true"):
        return all(WORD.fullmatch(w) and not w.startswith("-") for w in rest)
    if name == "python3":
        return rest in RUNS and os.path.realpath(str(here.root / rest[0])) == str(here.root / rest[0])
    if name == "git":
        return rest in (["status"], ["status", "--short"], ["status", "-s"])
    if name == "cp":
        return len(rest) > 2 and rest[0] == "-n" and all(re.fullmatch(r"core/(library|library/skills|templates)/[a-z0-9-]+\.(md|conf)", p) and inside(p) for p in rest[1:-1]) \
            and bool(PATH.fullmatch(rest[-1])) and here.mine(rest[-1].rstrip("/") + "/x")
    if name not in TAKES:
        return False
    plain, i = [], 0
    while i < len(rest):
        if rest[i].startswith("-"):
            if not re.fullmatch(TAKES[name], rest[i]):
                return False
            if rest[i] in ("-n", "-c") and name in ("head", "tail"):
                i += 1
                if i >= len(rest) or not rest[i].isdigit():
                    return False
        else:
            plain.append(rest[i])
        i += 1
    if name == "mkdir":
        return bool(plain) and all(PATH.fullmatch(p) and here.mine(p.rstrip("/") + "/x") for p in plain)
    if name == "grep":
        if not plain or not re.fullmatch(r"[\w .,:%+/-]+", plain[0]):
            return False
        plain = plain[1:]
    if name == "uniq" and len(plain) > 1:       # the second one is written to
        return False
    return all(inside(p) for p in plain) and (bool(plain) or piped or name == "ls")


def few(names):
    names = list(dict.fromkeys(names))
    return ", ".join(names[:4]) + (" and %d more" % (len(names) - 4) if len(names) > 4 else "")


def one(words, here):
    """What one step does, in words, or "" when there is nothing to say."""
    name, rest = os.path.basename(words[0]), words[1:]
    plain, flags = [w for w in rest if not w.startswith("-")], [w for w in rest if w.startswith("-")]
    if words[0] != name:
        return "Run the program %s. The app does not know what it does" % words[0][:80]
    show = lambda ps: few([here.where(p)[0] or "." for p in ps])        # noqa: E731
    if name in QUIET:
        names = [w for w in rest if re.search(r"[~*\[]|(?<!\$)\?", w)]
        return "List the file names that match %s" % few(names) if names else ""
    if name == "cd" and len(plain) == 1:
        return "Go to the folder %s" % show(plain)
    if name in ("python3", "python"):
        script = os.path.basename(plain[0]) if plain and not (flags and rest[0].startswith("-")) else ""
        if script in OURS and os.path.realpath(os.path.join(str(here.root), plain[0])) == os.path.join(str(here.root), "core/hooks" if script == "secrets-guard.py" else "scripts", script):
            do, check = OURS[script]
            return (check if check and "--check" in flags else do) + (": " + show(plain[1:]) if script == "secrets-guard.py" and plain[1:] else "")
        return "Run a small program%s. The app cannot tell you what it does" % (" from the file " + show(plain[:1]) if script else " that the AI wrote")
    if name == "mkdir" and plain and not set(flags) - {"-p"}:
        return "Make %s: %s" % ("a folder" if len(plain) == 1 else "folders", show(plain))
    if name == "touch" and plain and not flags:
        return "Make empty files: %s" % show(plain)
    if name == "cp" and len(plain) > 1 and not set(flags) - {"-n", "-r", "-R", "-p", "-v"}:
        return "Copy %s into %s%s" % (show(plain[:-1]), show(plain[-1:]), "" if "-n" in flags else ". Files with the same name are replaced")
    if name == "mv" and len(plain) > 1:
        return "Move or rename %s to %s" % (show(plain[:-1]), show(plain[-1:]))
    if name in ("rm", "rmdir", "unlink", "trash"):
        return "Delete %s%s" % (show(plain) or "files", "" if name == "trash" else ". This cannot be undone")
    if name == "git":
        act = plain[0] if plain and rest[0] == plain[0] else ""
        if act in GIT and not [f for f in flags if f not in ("--short", "-s", "--oneline", "--stat")]:
            return GIT[act] + (": " + show(plain[1:]) if plain[1:] else "")
        return GIT_ACT.get(act, "Run git, a tool that keeps versions of files: %s" % " ".join(rest)[:80])
    if name in ("curl", "wget"):
        host = re.search(r"https?://([^/\s:@]+)(?=[/:\s]|$)", " ".join(plain))
        return "Use the internet: %s" % (host.group(1) if host else "address not clear")
    if name in INSTALL:
        return "Install or run software with %s" % name
    if name == "sudo":
        return "Run something with full control of this computer"
    if name in TAKES or name in ("rg", "find", "sed", "tree", "diff"):
        known = {"find": r"-(name|type|maxdepth|iname|path)", "rg": r"-[nilcwFv]+", "sed": r"-n", "tree": r"-[aLd]+", "diff": r"-[qru]+"}
        if [f for f in flags if not re.fullmatch(TAKES.get(name) or known[name], f)] or name == "sed" and not (flags and plain and re.fullmatch(r"(\d+|\$)(,(\d+|\$))?p", plain[0])) or name == "uniq" and len(plain) > 1:
            return "Run %s with options that the app does not know%s" % (name, ": " + show(plain) if plain else "")
        if name in ("ls", "find", "tree"):
            spots = plain[:1] if name == "find" else plain
            return "Look at what is in %s" % (show(spots) if spots and spots != ["."] else "your Daedalus folder")
        seek = name in ("grep", "rg")
        files = plain[1:] if seek or name == "sed" else [p for n, p in enumerate(plain) if not (name in NUMBERS and p.isdigit())]
        if seek and not files and (name == "rg" or any("r" in f for f in flags)):
            return "Search everything in your Daedalus folder"
        return ("Search in %s" if seek else "Compare %s" if name == "diff" else "Read %s") % show(files) if files else ""
    return "Run %s. The app does not know what this does" % name[:60]


def card(command, here, moved=False):
    """What the approval card says about a command: title, note, list of steps, and whether the exact command starts open.
    moved: it does not start in the Daedalus folder, so the short paths here could mean something else."""
    from describe import visible        # here, because describe uses this file
    lines, sure = explain(command, here)
    lines, sure = [visible(x) for x in lines], sure and visible(command) == command     # hidden characters: always show the command
    first, _, more = lines[0].partition(". ")
    title = "Do these %d things?" % len(lines) if len(lines) > 1 else first + "?"
    note = " ".join(x.rstrip(".") + "." for x in (more if len(lines) == 1 else "", "It may start in another folder, so check the command" if moved else "", "What it reads goes to your AI provider" if any(re.match("Read |Search |Compare ", x) for x in lines) else "", "It runs on this computer, as you") if x)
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
    for n, (words, to) in enumerate(steps):
        line = one(words, here) if words else ""
        lines += [line] if line else []
        sure = sure and harmless(words, to, here, piped=n > 0)
        for how, p in to:
            there = os.path.exists(os.path.join(str(here.root), os.path.expanduser(p)))
            lines.append(("Add to %s" if how == ">>" else "Replace everything in %s" if there else "Make the file %s") % (here.where(p)[0]))
    lines = list(dict.fromkeys(lines)) or ["Show a line of text"]
    return lines[:MOST] + (["And %d more steps" % (len(lines) - MOST)] if len(lines) > MOST else []), sure and len(lines) <= MOST
