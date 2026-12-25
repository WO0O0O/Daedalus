"""Plain words for what a tool is about to do, always next to the exact input."""
import json
import os
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "core" / "hooks"))
import plain  # noqa: E402
import private_files  # noqa: E402  (the same list that the tools' own hooks use)

DETAIL_MAX = 200000
HIDDEN = re.compile("[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f"
                    "\u2028-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\U000e0000-\U000e0fff]")
FILE_TOOLS = ("Read", "Write", "Edit", "MultiEdit", "NotebookEdit")     # the title says it all, so the detail can start closed


def visible(text):
    """Show characters that could hide or reorder text, so a command reads as it will run."""
    return HIDDEN.sub(lambda m: "<U+%04X>" % ord(m.group()), str(text).replace("\r\n", "\n"))


def title(name):
    return " ".join(w if w in ("and", "of") else w.capitalize() for w in str(name).replace("_", "-").split("-"))


class Describer:
    """Plain words for what a tool is about to do. The exact input always goes with it."""

    def __init__(self, root):
        self.root = Path(root).resolve()

    def where(self, raw):
        """(short path, is it outside the Daedalus folder?). Links are followed first."""
        p = Path(os.path.expanduser(str(raw)))
        p = p if p.is_absolute() else self.root / p
        try:
            full = p.resolve()
            return visible(full.relative_to(self.root)), False
        except (ValueError, OSError, RuntimeError):
            return visible(p), True

    def really(self, raw):
        """Where a path outside the folder ends up, if a link takes it somewhere else."""
        p = os.path.join(str(self.root), os.path.expanduser(str(raw)))
        full = os.path.realpath(p)
        return visible(full) if full != os.path.normpath(p) else ""

    def off_limits(self, raw):
        """Why a file is off limits (passwords, keys, or the user's own list), or ""."""
        return private_files.why(raw, str(self.root))

    def warn(self, command, cwd=None):
        """A command can reach a file in ways we cannot see, so it is shown with a warning, not refused."""
        word, why = private_files.in_command(command, str(self.root), cwd)
        return "It names %s. %s." % (visible(word), why) if why else ""

    def warned(self, tool, given):
        found = private_files.judge(tool, given, str(self.root))
        return "It names %s. %s." % (visible(found[0]), found[1]) if found else ""

    def mine(self, raw):
        """Is this file inside me/, after following links? Not hidden files, such as settings in a .claude folder, or the off-limits list."""
        p = os.path.realpath(os.path.join(str(self.root), os.path.expanduser(str(raw))))
        if any(part.startswith(".") for part in p[len(str(self.root)):].split(os.sep)) or p == os.path.realpath(str(self.root / private_files.LIST)):
            return False
        return p.startswith(os.path.join(str(self.root), "me") + os.sep) and os.path.realpath(str(self.root / "me")) == str(self.root / "me")

    def step(self, tool, given):
        """A short line for the list of steps."""
        g = given if isinstance(given, dict) else {}
        path = g.get("file_path") or g.get("notebook_path")
        if tool in FILE_TOOLS and path:
            return {"Read": "Read ", "Write": "Write "}.get(tool, "Change ") + self.where(path)[0]
        if tool == "Bash":
            line = visible(g.get("command", "")).strip()
            return "Run " + (line if len(line) <= 100 and "\n" not in line else line.split("\n")[0][:100] + "…")
        if tool in ("Glob", "Grep"):
            if g.get("path"):
                return "Search " + self.where(g["path"])[0]
            away = tool == "Glob" and re.search(r"^[/~\\]|^\w:|\.\.", str(g.get("pattern", "")))
            return "Search files" if away else "Search your Daedalus folder"
        if tool == "WebSearch":
            return "Search the web for " + visible(g.get("query", ""))[:120]
        if tool == "WebFetch":
            url = visible(g.get("url", ""))
            return "Open " + (url if len(url) <= 100 else url[:100] + "…")
        if tool in ("Task", "Agent"):
            return "Pass this to " + visible(title(g.get("subagent_type") or "a helper"))
        if tool == "Skill":
            return "Use the skill " + visible(g.get("skill") or g.get("command") or "")[:80]
        if tool in ("TodoWrite", "TaskCreate", "TaskUpdate", "TaskList"):
            return "Update its to-do list"
        if tool == "AskUserQuestion":
            return "Ask you a question"
        if tool.startswith("mcp__"):
            parts = tool.split("__")
            return "Use %s from %s" % (visible(parts[-1]), visible(parts[1]))
        return "Use " + visible(tool)

    def ask(self, tool, given, moved=False):
        """What the approval card shows. `detail` is the exact input, never a summary written by the model."""
        g = given if isinstance(given, dict) else {}
        path = g.get("file_path") or g.get("notebook_path") or g.get("path")
        note, detail, outside, says, words = "", None, False, "", {}
        if path:
            short, outside = self.where(path)
            exists = os.path.exists(os.path.join(str(self.root), os.path.expanduser(str(path))))
            if tool == "Write":
                head = ("Replace " if exists else "Create ") + short + "?"
                note = "Everything now in this file will be replaced." if exists else "Makes one new file on this computer."
                detail = visible(g.get("content", ""))
            elif tool == "Edit":
                head, note = "Change " + short + "?", "Changes every match in the file." if g.get("replace_all") else ""
                detail = "Take out:\n%s\n\nPut in:\n%s" % (visible(g.get("old_string", "")), visible(g.get("new_string", "")))
            elif tool == "Read":
                head, detail = "Read " + short + "?", visible(path)
                note = "Its text goes to your AI provider."
            else:
                head = self.step(tool, g) + "?"
        elif tool == "Bash":
            detail = visible(g.get("command", ""))
            words = plain.card(g.get("command", ""), self, moved)
            head, note = words["title"], words["note"]
            says = visible(g.get("description", ""))[:300]
        elif tool == "WebFetch":
            head, detail = "Open this web address?", visible(g.get("url", ""))
            note = "The site can see the whole address."
        else:
            head = self.step(tool, g) + "?"
        known = {"Bash": {"command", "description", "timeout"}, "WebFetch": {"url", "prompt"}}
        if outside and self.really(path):
            note = (note + " It leads to " + self.really(path) + ".").strip()
        if detail is None or (tool in known and set(g) - known[tool]):
            detail = visible(json.dumps(given, indent=2, ensure_ascii=False))
            words = dict(words, open=True)
        detail, cut = self.exact(detail)
        warn = self.warned(tool, g)
        return {"title": head, "short": self.step(tool, g), "note": note, "says": says, "outside": outside, "open": bool(words.get("open", tool not in FILE_TOOLS) or warn or cut), "warn": warn, "plain": words.get("plain", []),
                "detail": detail, "cut": cut}

    def exact(self, text):
        """(text safe to show, was it cut?)"""
        text = visible(text)
        cut = len(text) > DETAIL_MAX
        return text[:DETAIL_MAX] + ("\n\n[Too long to show in full. Say no if you are not sure.]" if cut else ""), cut

    def card(self, head, short, detail, note="", command="", cwd=None):
        """An open approval card for a tool that has already put its request into words."""
        out = {"title": head, "short": short, "note": note, "open": True, "detail": self.exact(detail)[0], "chat": "", "warn": self.warn(command, cwd) if command else "", "plain": []}
        if command:
            moved = bool(cwd) and os.path.realpath(str(cwd)) != str(self.root)
            out.update({k: v for k, v in plain.card(command, self, moved).items() if k != "note"})
            out["note"] = (plain.card(command, self, moved)["note"] + " " + note).strip()
            out["open"] = out["open"] or bool(out["warn"]) or detail != command
        return out
