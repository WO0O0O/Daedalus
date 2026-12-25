"""Which AI tools are installed, which one is in use, and any keys typed in the app.

A key is kept in this program's memory only. It is handed to the one tool it belongs to and is gone when the app stops.
"""
import json
import os
import re
import shutil
import threading
import time
from pathlib import Path

import acp
import claude
import codex

ORDER = ("claude", "chatgpt", "gemini")
ABOUT = {
    "claude": {"name": "Claude", "maker": "Anthropic", "commands": ("claude",), "chat": claude.ClaudeChat, "key": "ANTHROPIC_API_KEY", "setup": "/initial-setup",
               "tool": "Claude Code", "install": "https://code.claude.com/docs/en/setup", "sign_in": "claude", "plan": "a paid Claude plan",
               "cost": "Needs a paid Claude plan (Pro or higher), or pay for what you use with a key"},
    "chatgpt": {"name": "ChatGPT", "maker": "OpenAI", "commands": ("codex",), "chat": codex.CodexChat, "key": "OPENAI_API_KEY", "setup": "$initial-setup",
                "tool": "Codex", "install": "https://developers.openai.com/codex/cli", "sign_in": "codex login", "plan": "a ChatGPT account",
                "cost": "Works with a free ChatGPT account, up to a limit. A paid plan gives you more"},
    "gemini": {"name": "Gemini", "maker": "Google", "commands": ("agy", "gemini"), "chat": acp.AcpChat, "key": "GEMINI_API_KEY",
               "setup": "Read AGENTS.md and run the initial setup in core/skills/initial-setup.md.",
               "tool": "Antigravity CLI", "install": "https://antigravity.google/docs/cli", "sign_in": "agy acp --login", "plan": "a Google account",
               "cost": "Works with a free Google account, up to a limit. A paid plan gives you more"}}
HELLO = ("My team has just been set up. Read me/profile.md. Then get to know me: ask me up to five short questions, one at a time, in plain words, about what I want help with. "
         "Skip what the profile already answers. At the end, tell me in a few lines what you learned. When I say yes, save it in the right overview.md files in me/domains/. You do not need to run any commands for this.")
PLACES = ("~/.local/bin", "~/.claude/local", "/opt/homebrew/bin", "/usr/local/bin")


def find(engine):
    """The user's installed command, or None. Never a copy of ours."""
    for name in ABOUT[engine]["commands"]:
        found = shutil.which(name)
        for place in PLACES if not found else ():
            p = os.path.join(os.path.expanduser(place), name)
            if os.path.isfile(p) and os.access(p, os.X_OK):
                found = p
                break
        if found:
            return found
    return None


MODEL = re.compile(r"[A-Za-z0-9][\w.:/\[\]-]{0,99}")


class Engines:
    ORDER = ORDER

    def __init__(self, root, commands=None, model=None):
        self.root, self.commands = Path(root), commands
        self.keys, self.lists, self.lock = {}, {}, threading.Lock()
        now = ("claude", None)
        self.saved = self.root / "me" / "config" / "app.json"
        try:
            got = json.loads(self.saved.read_text(encoding="utf-8"))
            if got.get("engine") in ORDER:
                now = (got["engine"], self.model_name(got.get("model")))
        except (OSError, ValueError, AttributeError):
            pass
        self.pick = (now[0], model or now[1])       # always read and replaced as one, so a tool never meets another tool's model or key

    @property
    def current(self):
        return self.pick[0]

    @property
    def model(self):
        return self.pick[1]

    @staticmethod
    def model_name(m):
        return m if isinstance(m, str) and MODEL.fullmatch(m) else None

    def key(self, engine):
        """(variable name, key) for a key typed in the app, or None."""
        key = self.keys.get(engine) if self.can_key(engine) else None
        return (ABOUT[engine]["key"], key) if key else None

    def command(self, engine):
        return self.commands.get(engine) if self.commands is not None else find(engine)

    def can_key(self, engine):
        """Antigravity CLI could store a key with the user's Google sign-in, so none is offered there until that is tested."""
        command = self.command(engine)
        return engine != "gemini" or bool(command) and "agy" not in os.path.basename(command)

    def chat(self, pick=None):
        engine, model = pick or self.pick
        chat = ABOUT[engine]["chat"](self.root, self.command(engine), model, self.key(engine))
        chat.engine = engine
        chat.refused = lambda m: self._keep(engine, m) if self.current == engine else None
        return chat

    def choose(self, engine, model):
        """Only a tool that is installed, and only a model from that tool's own list."""
        if engine not in ORDER or not self.command(engine) or not (model is None or model in [m["id"] for m in self.lists.get(engine) or []]):
            return False
        self._keep(engine, model)
        return True

    def _keep(self, engine, model):
        self.pick = (engine, model)
        try:
            self.saved.parent.mkdir(parents=True, exist_ok=True)
            self.saved.write_text(json.dumps({"engine": engine, "model": model}) + "\n", encoding="utf-8")
        except OSError:
            pass        # it still works, and is forgotten at the next start

    def set_key(self, engine, key):
        if engine not in ORDER or (key and not self.can_key(engine)) or not isinstance(key, str) or not re.fullmatch(r"[!-~]{16,400}|", key):
            return False
        with self.lock:
            self.keys.pop(engine, None)
            if key:
                self.keys[engine] = key
            self.lists.pop(engine, None)
        return True

    def signed_in(self, engine):
        """Yes, no or unknown."""
        command = self.command(engine)
        if self.keys.get(engine) and self.can_key(engine):
            return True
        if engine == "claude":
            return claude.signed_in(command)
        if engine == "chatgpt":
            return codex.signed_in(command)
        return None if "agy" in os.path.basename(command) or os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") else False

    def status(self, pick=None, every=False):
        """What the page shows for one chat: its AI and model, and what else could be used."""
        now, model = pick or self.pick
        out = []
        for e in ORDER:
            a, command = ABOUT[e], self.command(e)
            old = bool(command) and e == "gemini" and "agy" not in os.path.basename(command)
            out.append({"id": e, "name": a["name"], "maker": a["maker"], "tool": "Gemini CLI" if old else a["tool"], "install": a["install"], "plan": a["plan"], "cost": a["cost"],
                        "sign_in": "" if old else a["sign_in"], "installed": bool(command), "key": e in self.keys, "can_key": self.can_key(e),
                        "signed_in": self.signed_in(e) if command and (every or e == now) else None})
        return {"engines": out, "engine": now, "model": model}

    def models(self, pick=None, wait=30):
        """The models this account can use, from the tool itself. Asked once, then remembered."""
        engine, model = pick or self.pick
        with self.lock:
            if self.lists.get(engine):
                return {"engine": engine, "models": self.lists[engine], "model": model, "trouble": ""}
            if not self.command(engine):
                return {"engine": engine, "models": [], "model": None, "trouble": "Not installed."}
            chat = self.chat((engine, None))
            try:
                chat.ask_models()
                end = time.time() + wait
                with chat.cond:
                    while chat.models is None and chat.proc and time.time() < end:
                        chat.cond.wait(0.5)
                found = chat.models or []
            except OSError:
                found = []
            finally:
                chat.close()
            if found:
                self.lists[engine] = found
            return {"engine": engine, "models": found, "model": model, "trouble": "" if found else chat.trouble or "The list did not arrive. The tool's own choice of model still works."}
