"""One chat with an AI tool that the user has installed. Each tool has its own file; this is what they share.

The tool runs as a separate program that talks JSON, one message a line. Its messages become small events for the
page. Events are kept in memory, so a page that reloads gets everything back. Standard library only (Python 3.8+).
"""
import json
import os
import queue
import re
import shutil
import signal
import subprocess
import tempfile
import threading
import time
import uuid
from pathlib import Path

from describe import Describer, visible
from files import PICTURES, note as notes

STOP_WAIT = 10
LOST = re.compile(r"no conversation found|no rollout found|session not found", re.I)
HANDS = re.compile(r"^\s*→ ([a-z][a-z0-9-]{0,60}):", re.M)      # "→ career-coach: tailoring a CV" (AGENTS.md, Routing)
HOME = "daedalus-home-"
SAID_NO = "The user said no. Do not look for another way to do the same thing. Ask what they want instead."


def sweep():
    """Remove private folders left by a copy of the app that was killed."""
    if os.name == "nt":
        return
    for name in os.listdir(tempfile.gettempdir()):
        path, pid = os.path.join(tempfile.gettempdir(), name), name[len(HOME):].split("-")[0]
        if not name.startswith(HOME) or not pid.isdigit():
            continue
        try:
            if os.path.islink(path) or os.lstat(path).st_uid != os.getuid():
                continue
            os.kill(int(pid), 0)
        except ProcessLookupError:
            shutil.rmtree(path, ignore_errors=True)
        except (OSError, ValueError, OverflowError):
            pass        # another copy got there first, or it is not one of ours


class Chat:
    tool = "the tool"
    key_in_env = True
    asks_to_read = False        # must it ask before it reads a file in this folder?
    other_keys = ()     # more names for a key or sign-in that this tool reads. A typed key takes their place too

    def __init__(self, root, command, model=None, key=None):
        self.root, self.command, self.model, self.key = str(root), command, model, key      # key: (variable name, value) or None
        self.id, self.words = str(uuid.uuid4()), Describer(root)
        self.cond = threading.Condition(threading.RLock())
        self.events, self.count = [], 0
        self.proc, self.busy, self.closed, self.stopping, self.used = None, False, False, False, False
        self.waiting, self.block, self.blocks, self.free = {}, None, 0, False
        self.errors, self.outbox, self.private = "", None, None
        self.before, self.refused = None, None      # the model to go back to, and who to tell
        self.engine, self.title, self.at, self.keep = "", "", time.time(), None     # keep: saves the chat
        self.session, self.named, self.helpers, self.pictures = None, "", {}, []       # helpers: the agents at work, {id: name}

    # ---- what each tool's file fills in
    def _args(self):
        raise NotImplementedError

    def _begin(self, text):
        raise NotImplementedError

    def _reply(self, asked, choice, answers):
        raise NotImplementedError

    def _interrupt(self):
        raise NotImplementedError

    def _handle(self, message):
        raise NotImplementedError

    def _refuse(self, message):
        raise NotImplementedError

    def _hello(self):
        """Anything to say as soon as the program starts."""

    def _env(self):
        return {}

    def _switch(self, model):
        """Tell a running program to use another model."""

    # ---- saving and opening again
    def about(self):
        return {"engine": self.engine, "model": self.model, "title": self.title, "session": self.session or "", "at": self.at}

    def restore(self, chat_id, about, events):
        """Become a saved chat. What was allowed in it is not remembered, so it asks again."""
        self.id, self.title, self.at, self.session, self.used = chat_id, about["title"], about["at"], about["session"] or None, True
        self.events, self.count = events, len(events)
        self.blocks = max([e["block"] for e in events if e["type"] == "text"] or [0])      # new text must not take the place of old text
        left = {}       # in order, because a number can be used again after a restart
        for e in events:
            if e["type"] in ("approve", "question"):
                left[e["id"]] = True
            elif e["type"] == "answered":
                left.pop(e["id"], None)
        for i in left:
            self.emit("answered", id=i, ok=False, how="No longer needed")
        if events and self.events[-1]["type"] not in ("done", "error", "notice"):
            self.emit("error", text="Daedalus closed before this finished. Send a message to carry on.", detail="")

    def working(self):
        """The agents at work now, by name. Only what the tool or the reply itself has said."""
        return sorted(set(self.helpers.values()) | ({self.named} if self.named else set()))

    def warm(self):
        with self.cond:
            try:
                self._start()
            except OSError:
                pass        # the first message will say so

    def rest(self):
        """End the program of a quiet chat. The next message starts it again, with its memory."""
        with self.cond:
            if self.proc and not self.busy and not self.waiting:
                p, self.proc = self.proc, None      # forget it first, so a message sent now starts a new one
                self._kill(p)

    # ---- events
    def _clean(self, v):
        """Take the user's key out of anything a program prints. A key split across two pieces of a live reply can slip by."""
        if isinstance(v, str):
            return v.replace(self.key[1], "[your key]")
        if isinstance(v, dict):
            return {k: self._clean(x) for k, x in v.items()}
        return [self._clean(x) for x in v] if isinstance(v, list) else v

    def emit(self, kind, **more):
        with self.cond:
            self.count += 1
            self.events.append(dict(self._clean(more) if self.key else more, type=kind, n=self.count))
            if kind == "user" and not self.title:
                self.title = " ".join(self.events[-1]["text"].split())[:60]
            if kind in ("user", "approve", "question", "answered", "done", "error") and self.keep:
                self.at = time.time()
                self.keep(self)
            self.cond.notify_all()

    def after(self, n, wait):
        with self.cond:
            if self.count <= n and not self.closed:
                self.cond.wait(wait)
            return [e for e in self.events if e["n"] > n]

    def _delta(self, text):
        if not self.block:
            self.blocks += 1
            self.block = self.blocks
        self.emit("delta", block=self.block, text=text)

    def _text(self, text):
        """The whole text. It takes the place of its pieces."""
        if not self.block:
            self.blocks += 1
            self.block = self.blocks
        done, self.block = self.block, None
        self.events = [e for e in self.events if not (e["type"] == "delta" and e["block"] == done)]
        self.emit("text", block=done, text=text)
        said = HANDS.findall(text)
        if said:
            self.named = "" if said[-1] == "none" else said[-1]

    def _done(self, stopped=False, error=None, detail=""):
        self._withdraw()
        self.busy, self.stopping, self.block, self.named, self.helpers = False, False, None, "", {}
        if error and LOST.search(str(detail) + self.errors):
            error, detail = "%s no longer has this chat, so it cannot carry on. You can still read it here. Start a new chat to go on." % self.tool, ""
        if error:
            self.emit("error", text=error, detail=visible(detail)[:2000])
        else:
            self.emit("done", stopped=stopped)

    # ---- what the page can do
    def send(self, text, shown=None, files=(), names=()):
        """files: paths in this folder that came with the message, already checked."""
        tell = text + (notes(self.root, files, self.asks_to_read) if files else "")
        if names:       # the page shows the agents as Greek gods, and the AI only knows their real names
            tell += "\n\n(Note from the app: on this team, %s. This only matters if the user means someone on the team, and not a person, a company or a myth with the same name.)" % ", ".join("%s is %s" % (n["name"], "you, the one the user talks to" if n["id"] == "_guide" else "the agent " + n["id"]) for n in names)
        with self.cond:
            if self.closed or self.busy:
                return False
            self.busy = self.used = True
            self.emit("user", text=shown or text, **({"files": list(files)} if files else {}))
            self.pictures = [f for f in files if Path(f).suffix.lower() in PICTURES]
            if self._ensure():
                self._begin(tell)
            return True

    def _ensure(self):
        if self.proc and self.proc.poll() is None:
            return True
        try:
            self._start()
            return True
        except OSError:
            self._done(error="%s would not start. Check that it is installed, then try again." % self.tool)
            return False

    def answer(self, ask_id, choice, answers=None):
        """Answer one approval or question. Each can be answered once."""
        with self.cond:
            asked = self.waiting.get(ask_id)
            if not asked or choice not in ("allow", "chat", "deny"):
                return False
            clean = None
            if asked["questions"] is not None and choice != "deny":
                clean = self._answers(asked["questions"], answers)
                if choice != "allow" or clean is None:
                    return False
            if choice == "chat" and not asked["chat"]:
                return False
            del self.waiting[ask_id]
            self._reply(asked, choice, clean)
            how = "You said no" if choice == "deny" else "; ".join(clean.values()) if clean else "Allowed for this chat" if choice == "chat" else "Allowed"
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

    def set_model(self, model):
        with self.cond:
            if self.busy or self.closed:
                return False
            self.before, self.model = self.model, model
            if self.proc and self.proc.poll() is None:
                self._switch(model)
            return True

    def _model_refused(self):
        """Go back to the model before, and say so without ending the reply."""
        self.model = self.before
        if self.refused:
            self.refused(self.model)
        self.emit("notice", text="That model is not available. The chat carries on with the one before.")

    def stop(self):
        with self.cond:
            if not self.busy or self.stopping:
                return False
            self.stopping, p = True, self.proc
            self._interrupt()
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
            if self.private and not self.proc:
                shutil.rmtree(self.private, ignore_errors=True)

    # ---- asking the user
    def _ask(self, ask_id, asked, kind, **card):
        self.waiting[ask_id] = asked
        self.emit(kind, id=ask_id, **card)

    def _guard(self, asked, paths):
        """Say no by ourselves when a request names a file that is off limits."""
        for p in paths:
            why = self.words.off_limits(p)
            if why:
                text = "The app said no to %s. %s." % (self.words.where(p)[0], why)
                self._reply(asked, "deny", None)
                self.emit("notice", text=text)
                return True
        return False

    def _changed(self, item):
        """What a card shows is no longer what would happen, so the answer is no."""
        for k, asked in list(self.waiting.items()):
            if asked.get("item") == item:
                self._reply(self.waiting.pop(k), "deny", None)
                self.emit("answered", id=k, ok=False, how="It changed after you were asked, so the app said no")

    def _withdraw(self, only=None):
        for i in [only] if only else list(self.waiting):
            asked = self.waiting.pop(i, None)
            if asked:
                if not only:        # we are dropping it ourselves, so say no rather than leave it waiting
                    self._reply(asked, "deny", None)
                self.emit("answered", id=i, ok=False, how="No longer needed")

    # ---- the program
    def _private_home(self):
        """An empty folder for a tool's own settings, so a key typed here never touches the user's sign-in."""
        if not self.private:
            self.private = tempfile.mkdtemp(prefix="%s%d-" % (HOME, os.getpid()))
        return self.private

    def _start(self):
        env = dict(os.environ, **self._env())
        if self.key:        # the typed key takes the place of any key already set on this computer
            for name in (self.key[0],) + self.other_keys:
                env.pop(name, None)
            if self.key_in_env:
                env[self.key[0]] = self.key[1]
        new = {"creationflags": getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)} if os.name == "nt" else {"start_new_session": True}
        self.errors, self.stopping = "", False
        self.proc = p = subprocess.Popen(self._args(), cwd=self.root, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                         stderr=subprocess.PIPE, encoding="utf-8", errors="replace", **new)
        self.outbox = queue.Queue()
        for f, more in ((self._read, (self.outbox,)), (self._drain, ()), (self._post, (self.outbox,))):
            threading.Thread(target=f, args=(p,) + more, daemon=True).start()
        self._hello()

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

    def _kill(self, p, now=False):
        if not p or p.poll() is not None:
            return
        try:
            if os.name == "nt":
                p.terminate()
            else:
                os.killpg(p.pid, signal.SIGKILL if now else signal.SIGTERM)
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
        threading.Thread(target=make_sure, daemon=True).start()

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
                        except (KeyError, TypeError, AttributeError, ValueError, IndexError):
                            self._refuse(message)
        p.wait()
        box.put(None)
        for pipe in (p.stdout, p.stdin):
            try:
                pipe.close()
            except OSError:
                pass
        with self.cond:
            if self.proc is p:
                self.proc = None
            if self.closed and self.private:
                shutil.rmtree(self.private, ignore_errors=True)
            if self.closed or self.proc:
                return
            if self.busy and self.stopping:
                self._done(stopped=True)
            elif self.busy:
                time.sleep(0.1)     # let the last error line arrive
                self._done(error="%s stopped before it finished. Send your message again to carry on." % self.tool, detail=self.errors.strip())
            else:
                self._withdraw()
