"""One conversation with the user's own `claude` command. The only file that knows how to talk to it.

It starts `claude` with JSON input and output, and turns what comes back into small events for the page.
Approval requests arrive on the same channel because of `--permission-prompt-tool stdio`. The Agent SDK works
this way, but the public CLI reference does not describe `stdio`, so check this file against new releases.
Tested with Claude Code 2.1.352. Standard library only (Python 3.8+).
"""
import json
import os
import queue
import re
import shutil
import signal
import subprocess
import threading
import time
import uuid
from pathlib import Path

DETAIL_MAX = 200000
STOP_WAIT = 10
SAID_NO = "The user said no. Do not look for another way to do the same thing. Ask what they want instead."
LABEL_MAX = 60
HIDDEN = re.compile("[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f"
                    "\u2028-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\U000e0000-\U000e0fff]")
FILE_TOOLS = ("Read", "Write", "Edit", "MultiEdit", "NotebookEdit")     # the title says it all, so the detail can start closed


def find_claude():
    """The user's installed command, or None. Never a copy of ours."""
    found = shutil.which("claude")
    if found:
        return found
    for p in ("~/.local/bin/claude", "~/.claude/local/claude", "/opt/homebrew/bin/claude", "/usr/local/bin/claude"):
        p = os.path.expanduser(p)
        if os.access(p, os.X_OK) and os.path.isfile(p):
            return p
    return None


def check(command):
    """Installed? Signed in? Account details stay here: only yes, no or unknown goes to the page."""
    if not command:
        return {"installed": False, "signed_in": None}
    try:
        p = subprocess.run([command, "auth", "status"], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                           stderr=subprocess.DEVNULL, timeout=20)
        signed_in = json.loads(p.stdout.decode("utf-8", "replace")).get("loggedIn")
    except (OSError, ValueError, AttributeError, subprocess.TimeoutExpired):
        signed_in = None        # an older version, or no answer: let the user try
    return {"installed": True, "signed_in": signed_in if isinstance(signed_in, bool) else None}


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

    def mine(self, raw):
        """Is this file inside me/, after following links? Not hidden files, such as settings in a .claude folder."""
        p = os.path.realpath(os.path.join(str(self.root), os.path.expanduser(str(raw))))
        if any(part.startswith(".") for part in p[len(str(self.root)):].split(os.sep)):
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

    def ask(self, tool, given):
        """What the approval card shows. `detail` is the exact input, never a summary written by the model."""
        g = given if isinstance(given, dict) else {}
        path = g.get("file_path") or g.get("notebook_path") or g.get("path")
        note, detail, outside, says = "", None, False, ""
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
            head, detail = "Run this command?", visible(g.get("command", ""))
            note = "It runs on this computer, as you."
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
        cut = len(detail) > DETAIL_MAX
        return {"title": head, "short": self.step(tool, g), "note": note, "says": says, "outside": outside, "open": tool not in FILE_TOOLS,
                "detail": detail[:DETAIL_MAX] + ("\n\n[Too long to show in full. Say no if you are not sure.]" if cut else ""), "cut": cut}


def for_this_chat(tool, suggestions, mine=False):
    """The narrow permission behind "Allow in this chat": (updates, label) or None. It ends with the chat.

    File changes: only in me/. Never the "accept edits" mode: it covers the scripts and hooks that Daedalus runs,
    so changing one of those would be a way to run a command without asking. Other tools: only the ones listed
    here, only a rule that Claude Code suggests, and only if the whole rule fits on the button.
    """
    def grant(rule):
        return [{"type": "addRules", "rules": [rule], "behavior": "allow", "destination": "session"}]
    if tool in ("Write", "Edit"):
        return (grant({"toolName": "Edit", "ruleContent": "/me/**"}), "Allow changes in me/ in this chat") if mine else None
    if tool not in ("Bash", "WebFetch", "WebSearch"):
        return None
    for s in suggestions if isinstance(suggestions, list) else []:
        if not isinstance(s, dict) or s.get("type") != "addRules" or s.get("behavior") != "allow":
            continue
        rules = s.get("rules")
        if not isinstance(rules, list) or len(rules) != 1 or not isinstance(rules[0], dict) or rules[0].get("toolName") != tool:
            continue
        content = rules[0].get("ruleContent")
        if tool == "WebSearch" and not content:
            return grant({"toolName": tool}), "Allow web searches in this chat"
        if not isinstance(content, str) or "\n" in content or not re.search(r"\w", content) or len(visible(content)) > LABEL_MAX:
            continue
        if tool == "WebFetch":
            if not re.fullmatch(r"domain:[A-Za-z0-9.-]+", content):
                continue
            label = "Allow %s in this chat" % content[7:]
        elif "*" in content:
            start = re.fullmatch(r"([^*]*\w)(?::| )\*", content)
            if not start:
                continue
            label = "Allow commands starting with “%s” in this chat" % visible(start.group(1))
        else:
            label = "Allow “%s” in this chat" % visible(content)
        return grant({"toolName": tool, "ruleContent": content}), label
    return None


class Chat:
    """One chat. Events are kept in memory, so a page that reloads gets everything back."""

    def __init__(self, root, command, model=None):
        self.root, self.command, self.model = str(root), command, model
        self.id, self.words = str(uuid.uuid4()), Describer(root)
        self.cond = threading.Condition(threading.RLock())
        self.events, self.count = [], 0
        self.proc, self.started, self.busy, self.closed, self.stopping = None, False, False, False, False
        self.waiting, self.agents, self.block, self.blocks = {}, {}, None, 0
        self.errors, self.outbox = "", None

    # ---- events
    def emit(self, kind, **more):
        with self.cond:
            self.count += 1
            self.events.append(dict(more, type=kind, n=self.count))
            self.cond.notify_all()

    def after(self, n, wait):
        with self.cond:
            if self.count <= n and not self.closed:
                self.cond.wait(wait)
            return [e for e in self.events if e["n"] > n]

    # ---- what the page can do
    def send(self, text, shown=None):
        with self.cond:
            if self.closed or self.busy:
                return False
            if not (self.proc and self.proc.poll() is None):
                try:
                    self._start()
                except OSError:
                    self.emit("error", text="Claude Code would not start. Check that it is installed, then try again.")
                    return True
            self.busy = True
            self.emit("user", text=shown or text)
            self._write({"type": "user", "message": {"role": "user", "content": text}})
            return True

    def answer(self, ask_id, choice, answers=None):
        """Answer one approval or question. Each can be answered once."""
        with self.cond:
            w = self.waiting.get(ask_id)
            if not w or choice not in ("allow", "chat", "deny"):
                return False
            reply = {"behavior": "allow", "updatedInput": w["input"]}
            how = "Allowed"
            if choice == "deny":
                reply, how = {"behavior": "deny", "message": SAID_NO}, "You said no"
            elif w["questions"] is not None:
                clean = self._answers(w["questions"], answers)
                if choice != "allow" or clean is None:
                    return False
                reply["updatedInput"] = dict(w["input"], answers=clean)
                how = "; ".join(clean.values())
            elif choice == "chat":
                if not w["chat"]:
                    return False
                reply["updatedPermissions"], how = w["chat"][0], "Allowed for this chat"
            del self.waiting[ask_id]
            self._write({"type": "control_response", "response": {"subtype": "success", "request_id": ask_id, "response": reply}})
            self.emit("answered", id=ask_id, ok=choice != "deny", how=how)
            return True

    @staticmethod
    def _answers(questions, answers):
        """{question: answer} with exactly the questions that were asked, or None."""
        if not isinstance(answers, dict) or set(answers) != set(questions):
            return None
        if not all(isinstance(v, str) and 0 < len(v.strip()) <= 4000 for v in answers.values()):
            return None
        return {q: answers[q].strip() for q in questions}

    def stop(self):
        with self.cond:
            if not self.busy or self.stopping:
                return False
            self.stopping, p = True, self.proc
            self._write({"type": "control_request", "request_id": "stop-" + uuid.uuid4().hex, "request": {"subtype": "interrupt"}})
        t = threading.Timer(STOP_WAIT, self._force_stop, [p])
        t.daemon = True
        t.start()
        return True

    def close(self):
        self.closed = True
        self._kill(self.proc)       # first, and without the lock, so nothing can hold it up
        with self.cond:
            self._kill(self.proc)   # again, in case one was starting
            self.cond.notify_all()

    # ---- the process
    def _start(self):
        cmd = [self.command, "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
               "--include-partial-messages", "--permission-prompt-tool", "stdio", "--permission-mode", "default",
               # The user's global allow rules are left out, so an approval here never depends on them.
               "--setting-sources", "project,local", "--resume" if self.started else "--session-id", self.id]
        if self.model:
            cmd += ["--model", self.model]
        new = {"creationflags": getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)} if os.name == "nt" else {"start_new_session": True}
        self.errors, self.stopping = "", False
        self.proc = p = subprocess.Popen(cmd, cwd=self.root, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                         encoding="utf-8", errors="replace", **new)
        self.outbox = queue.Queue()
        for f, more in ((self._read, (self.outbox,)), (self._drain, ()), (self._post, (self.outbox,))):
            threading.Thread(target=f, args=(p,) + more, daemon=True).start()

    def _write(self, message):
        if self.outbox:
            self.outbox.put(json.dumps(message) + "\n")

    @staticmethod
    def _post(p, box):
        """Send messages one by one. Its own thread, so a full pipe never blocks the rest of the app."""
        for line in iter(box.get, None):
            try:
                p.stdin.write(line)
                p.stdin.flush()
            except (OSError, ValueError):
                return      # it has ended: the reader reports that

    def _kill(self, p):
        if not p or p.poll() is not None:
            return
        try:
            if os.name == "nt":
                p.terminate()
            else:
                os.killpg(p.pid, signal.SIGTERM)
        except (OSError, ProcessLookupError):
            pass

        def make_sure():
            try:
                p.wait(5)
            except subprocess.TimeoutExpired:
                try:
                    p.kill() if os.name == "nt" else os.killpg(p.pid, signal.SIGKILL)
                except (OSError, ProcessLookupError):
                    pass
        t = threading.Thread(target=make_sure, daemon=True)
        t.start()
        return t

    def _force_stop(self, p):
        with self.cond:
            if self.proc is p and self.stopping and self.busy:
                self._kill(p)

    def _drain(self, p):
        with p.stderr:
            for line in p.stderr:
                self.errors = (self.errors + line)[-2000:]

    def _read(self, p, box):
        for line in p.stdout:
            try:
                message = json.loads(line)
            except ValueError:
                continue
            if isinstance(message, dict):
                with self.cond:
                    if self.proc is p and not self.closed:
                        try:
                            self._handle(message)
                        except (KeyError, TypeError, AttributeError, ValueError):
                            self._refuse(message)
        p.wait()
        box.put(None)
        for pipe in (p.stdout, p.stdin):
            try:
                pipe.close()
            except OSError:
                pass
        with self.cond:
            if self.proc is not p or self.closed:
                return
            self.proc = None
            self._withdraw()
            if self.busy:
                stopped, self.busy, self.stopping = self.stopping, False, False
                if stopped:
                    self.emit("done", stopped=True)
                else:
                    time.sleep(0.1)     # let the last error line arrive
                    self.emit("error", text="Claude Code stopped before it finished. Send your message again to carry on.",
                              detail=visible(self.errors.strip()))

    def _refuse(self, m):
        """A request we could not read. Never leave it hanging, and never say yes."""
        if m.get("type") == "control_request" and m.get("request_id"):
            self._write({"type": "control_response", "response": {"subtype": "error", "request_id": m["request_id"],
                                                                  "error": "This app cannot answer that request."}})

    def _withdraw(self, only=None):
        for i in [only] if only else list(self.waiting):
            if self.waiting.pop(i, None):
                if not only:        # we are dropping it ourselves, so say no rather than leave it waiting
                    self._write({"type": "control_response", "response": {"subtype": "success", "request_id": i,
                                                                          "response": {"behavior": "deny", "message": "No longer needed."}}})
                self.emit("answered", id=i, ok=False, how="No longer needed")

    # ---- messages from claude
    def _handle(self, m):
        kind, inner = m.get("type"), m.get("parent_tool_use_id")
        if kind == "system" and m.get("subtype") == "init":
            self.started = True
        elif kind == "stream_event" and not inner:
            e = m["event"]
            if e["type"] == "content_block_start" and e["content_block"]["type"] == "text":
                self.blocks += 1
                self.block = self.blocks
            elif e["type"] == "content_block_delta" and e["delta"]["type"] == "text_delta" and self.block:
                self.emit("delta", block=self.block, text=e["delta"]["text"])
        elif kind == "assistant":
            for b in m["message"]["content"]:
                if b["type"] == "text" and not inner:
                    if not self.block:
                        self.blocks += 1
                        self.block = self.blocks
                    done, self.block = self.block, None
                    self.events = [e for e in self.events if not (e["type"] == "delta" and e["block"] == done)]
                    self.emit("text", block=done, text=b["text"])
                elif b["type"] == "tool_use":
                    given = b.get("input") or {}
                    if b["name"] in ("Task", "Agent"):
                        self.agents[b["id"]] = visible(title(given.get("subagent_type") or "helper"))
                    if b["name"] != "AskUserQuestion":
                        self.emit("step", text=self.words.step(b["name"], given), who=self.agents.get(inner, ""))
        elif kind == "control_request":
            r = m["request"]
            if r.get("subtype") != "can_use_tool" or not isinstance(r.get("input"), dict):
                return self._refuse(m)
            self._ask(m["request_id"], r)
        elif kind == "control_cancel_request":
            self._withdraw(m.get("request_id"))
        elif kind == "result":
            stopped, self.busy, self.stopping, self.block = self.stopping, False, False, None
            self._withdraw()
            if m.get("is_error") and not stopped:
                self.emit("error", text="That did not finish.", detail=visible(m.get("result") or m.get("subtype") or "")[:2000])
            else:
                self.emit("done", stopped=stopped)

    def _ask(self, ask_id, r):
        tool, given = str(r["tool_name"]), r["input"]
        if tool == "AskUserQuestion":
            shown = [{"question": q["question"], "header": str(q.get("header") or ""), "multi": bool(q.get("multiSelect")),
                      "options": [{"label": o["label"], "description": str(o.get("description") or "")} for o in q["options"]]}
                     for q in given["questions"]]
            names = [q["question"] for q in shown]
            if not names or len(set(names)) != len(names) or not all(isinstance(n, str) for n in names):
                raise ValueError("unreadable question")
            self.waiting[ask_id] = {"input": given, "questions": names, "chat": None}
            self.emit("question", id=ask_id, questions=shown)
            return
        card = self.words.ask(tool, given)
        extra = None if card["outside"] or card["cut"] else for_this_chat(
            tool, r.get("permission_suggestions"), self.words.mine(given.get("file_path") or "/"))
        self.waiting[ask_id] = {"input": given, "questions": None, "chat": extra}
        self.emit("approve", id=ask_id, chat=extra[1] if extra else "", **{k: v for k, v in card.items() if k != "cut"})
