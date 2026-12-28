"""Every chat: the ones that are open, and the ones saved in me/chats/ so that they can be opened again.

A saved chat is one file: a line about the chat, then one line for each thing the page shows. Only this user can read it.
Git never takes it, not even into a private backup, and AI tools may not open it (core/hooks/private_files.py).
"""
import json
import math
import os
import re
import shutil
import threading
import time
from pathlib import Path

ID = re.compile(r"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}")
KINDS = {"user", "text", "step", "approve", "question", "answered", "done", "notice", "error"}
# what the page counts on, for each kind of line
NEEDS = {"user": {"text": str}, "text": {"text": str, "block": int}, "step": {"text": str}, "approve": {"id": str, "title": str, "detail": str}, "question": {"id": str, "questions": list},
         "answered": {"id": str, "how": str}, "notice": {"text": str}, "error": {"text": str}}
SHOWN, FILE_MAX = 300, 50_000_000
WARM = 4            # how many quiet chats keep their program running, so the next reply starts fast
BUSY_MAX = 6        # how many chats may work at the same time


class Shelf:
    def __init__(self, root, engines):
        self.folder, self.engines = Path(root) / "me" / "chats", engines
        self.open, self.info, self.gone, self.lock = {}, {}, set(), threading.RLock()       # gone: deleted, and never to be written again
        try:
            files = [p for p in self.folder.glob("*.json") if ID.fullmatch(p.stem) and not p.is_symlink()]
            for p in self.folder.glob("*.new"):     # left by a crash in the middle of a save
                try:
                    p.unlink()
                except OSError:
                    pass
        except OSError:
            files = []
        for p in files:
            try:
                with p.open(encoding="utf-8") as f:
                    about = self._about(json.loads(f.readline(100000)))
                if about:
                    self.info[p.stem] = about
            except (OSError, ValueError, RecursionError, OverflowError):
                pass        # not one of ours, or damaged: leave it alone

    def _about(self, d):
        ok = isinstance(d, dict) and d.get("engine") in self.engines.ORDER and all(isinstance(d.get(k), str) for k in ("title", "session")) and type(d.get("at")) in (int, float) and math.isfinite(d["at"])
        return {"engine": d["engine"], "model": self.engines.model_name(d.get("model")), "title": d["title"][:80], "session": d["session"][:200], "at": d["at"]} if ok else None

    # ---- chats
    def draft(self):
        """An empty chat with the AI, model and key chosen now."""
        with self.lock:
            for c in [c for c in self.open.values() if not c.used]:
                if (c.engine, c.model) == self.engines.pick and c.key == self.engines.key(c.engine):
                    return c
                self.open.pop(c.id).close()
            c = self.engines.chat()
            c.keep = self.save
            if c.engine == "gemini" and c.command:      # it is slow to start, so start it before the first message. It sends nothing yet
                c.warm()
            self.open[c.id] = c
            return c

    def renew(self):
        """Close the empty chats, so that the next one sees a team that has just been built."""
        with self.lock:
            for c in [c for c in self.open.values() if not c.used]:
                self.open.pop(c.id).close()

    def get(self, chat_id):
        """An open chat, or a saved one, opened again. None if there is no such chat."""
        with self.lock:
            c = self.open.get(chat_id)
            if c or chat_id not in self.info or chat_id in self.gone:
                return c
            about, events = self.info[chat_id], []
            try:
                p = self.folder / (chat_id + ".json")
                if p.is_symlink() or p.stat().st_size > FILE_MAX:
                    return None
                for line in p.read_text(encoding="utf-8").splitlines()[1:]:
                    e = json.loads(line)
                    if isinstance(e, dict) and e.get("type") in KINDS and all(type(e.get(k)) is t for k, t in NEEDS.get(e["type"], {}).items()):
                        events.append(dict(e, n=len(events) + 1))
            except (OSError, ValueError, RecursionError):
                return None     # it stays in the list, so it can be deleted
            c = self.engines.chat((about["engine"], about["model"]))
            c.restore(chat_id, about, events)
            c.keep = self.save
            self.open[chat_id] = c
            return c

    def list(self):
        """What the sidebar shows, newest first."""
        with self.lock:
            both = dict(self.info)
            for c in self.open.values():
                if c.used:
                    both[c.id] = c.about()
            out = []
            for i, a in both.items():
                c = self.open.get(i)
                state = "need" if c and c.waiting else "busy" if c and c.busy else ""
                out.append({"id": i, "title": a["title"], "engine": a["engine"], "at": int(a["at"]), "state": state, "agents": c.working() if c and state else []})
        return sorted(out, key=lambda x: -x["at"])[:SHOWN]

    def may_start(self, chat):
        """Room for one more reply? Also ends the programs of quiet chats that nobody has used for a while."""
        with self.lock:
            others = [c for c in self.open.values() if c is not chat]
        if sum(c.busy for c in others) >= BUSY_MAX:
            return False
        for c in sorted([c for c in others if c.proc and not c.busy], key=lambda c: -c.at)[WARM:]:
            c.rest()
        return True

    def delete(self, chat_id):
        with self.lock:
            c, known = self.open.pop(chat_id, None), self.info.pop(chat_id, None)
            if c or known:
                self.gone.add(chat_id)
        if c:
            c.keep = None
            c.close()
        if not c and not known:
            return False
        with c.cond if c else self.lock:        # after any save that was under way
            try:        # also in the copy that was made before an update: deleted is deleted
                (self.folder.parent.parent / ".update" / "copy" / "me" / "chats" / (chat_id + ".json")).unlink()
            except OSError:
                pass
            for end in (".json", ".new"):
                try:
                    (self.folder / (chat_id + end)).unlink()
                except FileNotFoundError:
                    pass
                except OSError:     # still there: show it again
                    self.gone.discard(chat_id)
                    if known:
                        self.info[chat_id] = known
                    return False
            self.info.pop(chat_id, None)
        return True

    # ---- files
    def save(self, chat):
        """Called by the chat, which holds its own lock. Never takes ours, so the two cannot wait for each other."""
        if chat.id in self.gone:
            return
        about = chat.about()
        lines = [json.dumps(about)] + [json.dumps(e) for e in chat.events if e["type"] in KINDS]
        try:
            self.folder.mkdir(parents=True, exist_ok=True)
            self.folder.chmod(0o700)
            note = self.folder / ".gitignore"
            if not note.exists():
                note.write_text("# Chats stay on this computer.\n*\n", encoding="utf-8")
            new = self.folder / (chat.id + ".new")
            with os.fdopen(os.open(str(new), os.O_WRONLY | os.O_CREAT | os.O_TRUNC | getattr(os, "O_NOFOLLOW", 0), 0o600), "w", encoding="utf-8") as f:
                f.write("\n".join(lines) + "\n")
            os.replace(str(new), str(self.folder / (chat.id + ".json")))
            self.info[chat.id] = about
        except OSError:     # a full or locked disk must not stop the chat
            try:
                (self.folder / (chat.id + ".new")).unlink()
            except OSError:
                pass

    def shut(self):
        with self.lock:
            chats = list(self.open.values())
        for c in chats:
            if c.busy:
                with c.cond:
                    self.save(c)
            c.close()
        end = time.time() + 6
        for c in chats:
            p = c.proc
            if p:
                try:
                    p.wait(max(0.1, end - time.time()))
                except Exception:
                    pass
            if c.private:
                shutil.rmtree(c.private, ignore_errors=True)
