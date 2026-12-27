"""Gemini, through the open Agent Client Protocol (agentclientprotocol.com): Antigravity CLI (`agy acp`), which works
with a Google account, or Gemini CLI (`gemini --acp`), which needs a key.

The chat only starts if the tool confirms that it is in its "default" mode, the one that asks before edits and commands.
"""
import base64
import json
import os
from pathlib import Path

from describe import private_files, visible
from files import PICTURES, SIZE_MAX, load
from rpc import RpcChat

ASKING = "default"
SIGN_IN = -32000


class AcpChat(RpcChat):
    other_keys = ("GOOGLE_API_KEY",)
    version = {"jsonrpc": "2.0"}

    def __init__(self, *args, **more):
        super().__init__(*args, **more)
        self.can_load, self.quiet = False, False
        self.said, self.acts, self.option = "", {}, None

    @property
    def agy(self):
        return "agy" in os.path.basename(self.command or "")

    @property
    def tool(self):
        return "Antigravity CLI" if self.agy else "Gemini CLI"

    def _args(self):
        return [self.command, "acp"] if self.agy else [self.command, "--acp", "--approval-mode", ASKING]

    def _env(self):
        # Keys are for Gemini CLI only (see engines.can_key). It gets a settings folder of its own, so the user's sign-in choice is left alone.
        return {"GEMINI_CLI_HOME": self._private_home()} if self.key else {}

    def _greet(self):
        self._call("initialize", {"protocolVersion": 1, "clientCapabilities": {}, "clientInfo": {"name": "daedalus", "title": "Daedalus", "version": "0.1"}}, self._greeted)

    def _greeted(self, result, error):
        if error or result.get("protocolVersion") != 1:
            return self._fail("%s would not start. An update may help." % self.tool, str((error or {}).get("message") or ""))
        self.can_see = bool(((result.get("agentCapabilities") or {}).get("promptCapabilities") or {}).get("image"))
        self.can_load = bool((result.get("agentCapabilities") or {}).get("loadSession"))
        self._open()

    @staticmethod
    def _modes(result):
        """Every mode the tool reports. It can say so in two places."""
        said = [(result.get("modes") or {}).get("currentModeId"), result.get("currentModeId")]
        said += [o.get("currentValue") for o in result.get("configOptions") or [] if isinstance(o, dict) and "mode" in (o.get("category"), o.get("id"))]
        return {m for m in said if m is not None}

    def _open(self):
        where = {"cwd": self.root, "mcpServers": []}
        if self.session and self.can_load:
            self.quiet = True       # it repeats the old messages, which the page already has
            self._call("session/load", dict(where, sessionId=self.session), self._opened)
        elif self.session:      # never start again without its memory and say nothing
            self._fail("%s cannot carry on an old chat. You can still read it here. Start a new chat to go on." % self.tool)
        else:
            self._call("session/new", where, self._opened)

    def _opened(self, result, error):
        self.quiet = False
        if error:
            if error.get("code") == SIGN_IN:
                return self._fail("Sign in first. Open a terminal, type %s, then come back." % "agy acp --login" if self.agy else "Gemini CLI needs a Gemini API key. Add one in the model menu.")
            return self._fail("%s could not open the chat." % self.tool, str(error.get("message")))
        self.session = result.get("sessionId") or self.session
        options = {o.get("category") or o.get("id"): o for o in result.get("configOptions") or [] if isinstance(o, dict) and o.get("type") == "select"}
        found = result.get("models") or {}
        if options.get("model"):
            self.option, now = options["model"]["id"], options["model"].get("currentValue")
            flat = [x for o in options["model"]["options"] for x in (o.get("options") or [o])]
            self.models = [{"id": x["value"], "name": str(x["name"]), "about": str(x.get("description") or ""), "more": False} for x in flat]
        else:
            now = found.get("currentModelId")
            self.models = [{"id": x["modelId"], "name": str(x["name"]), "about": str(x.get("description") or ""), "more": False} for x in found.get("availableModels") or []]
        self.first = self.first or now
        modes = self._modes(result)
        if modes == {ASKING}:
            return self._asks({}, None)
        if len(modes) > 1:
            return self._asks({}, {"message": "It reports two modes at once."})
        self._call("session/set_mode", {"sessionId": self.session, "modeId": ASKING}, self._asks)

    def _asks(self, result, error):
        if error:
            return self._fail("%s did not confirm that it asks before it acts, so the app will not use it." % self.tool, str(error.get("message")))
        if self.model:
            self._switch(self.model)
        self._go()

    def _switch(self, model):
        model = model or self.first
        if not model or not self.session:
            return

        def set_(result, error):
            if error:
                self._model_refused()
            elif self._modes(result) - {ASKING}:
                self._left()
        if self.option:
            self._call("session/set_config_option", {"sessionId": self.session, "configId": self.option, "value": model}, set_)
        else:
            self._call("session/set_model", {"sessionId": self.session, "modelId": model}, set_)

    def _turn(self, text):
        self._call("session/prompt", {"sessionId": self.session, "prompt": [{"type": "text", "text": text}] + self._images()}, self._ended)

    def _images(self):
        """The pictures themselves, if the tool says that it takes them."""
        if not self.can_see:
            return []
        out = []
        for p in self.pictures:
            try:
                out.append({"type": "image", "mimeType": PICTURES[Path(p).suffix.lower()], "data": base64.b64encode(load(self.root, p, SIZE_MAX)).decode("ascii")})
            except OSError:
                pass        # it has gone since. The message still names it
        return out

    def _ended(self, result, error):
        self._flush()
        why = result.get("stopReason")
        if error and not self.stopping:
            return self._done(error="That did not finish.", detail=str(error.get("message")))
        odd = {"max_tokens": "It stopped because the reply was too long.", "max_turn_requests": "It stopped after too many steps. Say “carry on” to continue.", "refusal": "It declined to answer that."}.get(why)
        self._done(why == "cancelled" or bool(error), odd)

    def _interrupt(self):
        if self.session and self.ready:
            self._withdraw()
            self._notify("session/cancel", {"sessionId": self.session})

    # ---- messages from the tool
    def _flush(self):
        if self.said.strip():
            self._text(self.said)
        self.said, self.block = "", None

    def _event(self, method, p):
        if method != "session/update" or p.get("sessionId") != self.session or self.quiet:
            return
        u = p["update"]
        kind = u.get("sessionUpdate")
        if kind == "agent_message_chunk" and u["content"].get("type") == "text":
            self.said += u["content"]["text"]
            self._delta(u["content"]["text"])
        elif kind == "tool_call":
            self._flush()
            self._changed(u["toolCallId"])
            self.acts[u["toolCallId"]] = dict(u)
            self.emit("step", text=self._name(u), who="")
        elif kind == "tool_call_update":
            old = dict(self.acts.get(u["toolCallId"]) or {})
            new = self._merge(u)
            if any(old.get(k) != new.get(k) for k in ("title", "kind", "content", "locations", "rawInput")):
                self._changed(u["toolCallId"])
        elif kind in ("current_mode_update", "config_option_update") and self._modes(u) - {ASKING}:
            self._left()

    def _left(self):
        """It is no longer in the mode that asks. End it at once."""
        p, self.proc, self.ready = self.proc, None, False
        self._kill(p, now=True)
        if self.busy:
            self._done(error="%s left the mode that asks before it acts, so the app stopped it. Send your message again to carry on." % self.tool)

    def _merge(self, u):
        act = self.acts.setdefault(u["toolCallId"], {})
        act.update({k: v for k, v in u.items() if v is not None})
        return act

    def _name(self, act):
        name = visible(act.get("title") or "a tool").strip().split("\n")[0]
        name = name if len(name) <= 100 else name[:100] + "…"
        return {"execute": "Run ", "read": "Read ", "edit": "Change ", "search": "Search ", "fetch": "Open ", "delete": "Delete "}.get(act.get("kind"), "Use ") + name

    @staticmethod
    def _known(diff):
        """Nothing in it but what the card shows. Gemini CLI adds a note that says whether the file is new."""
        return set(diff) <= {"type", "path", "oldText", "newText", "_meta"} and diff.get("_meta") in (None, {"kind": "add"}, {"kind": "modify"})

    @staticmethod
    def _repeats(raw, diffs):
        """Does the raw request say exactly what these changes show, and nothing more? (Antigravity CLI sends both.)"""
        if raw is None:
            return True
        if not isinstance(raw, dict) or any(raw.get("Path") != d["path"] for d in diffs):
            return False
        if set(raw) - {"Overwrite"} == {"Path", "Content"} and raw.get("Overwrite") in (None, True, False):     # the card says Replace
            return len(diffs) == 1 and not diffs[0].get("oldText") and raw["Content"] == diffs[0]["newText"]
        return set(raw) == {"Path", "Edits"} and raw["Edits"] == [{"Target": d.get("oldText"), "Replacement": d["newText"]} for d in diffs]

    def _change(self, path, diffs):
        """(verb, path, text) for one file."""
        if any(d.get("oldText") for d in diffs):
            return "Change", path, "\n\n".join("Before:\n%s\n\nAfter:\n%s" % (d.get("oldText") or "", d["newText"]) for d in diffs)
        # No old text: a new file, or one that is about to lose what it holds now.
        there = os.path.lexists(os.path.join(self.root, os.path.expanduser(path)))
        return "Replace" if there else "Create", path, "\n\n".join(d["newText"] for d in diffs)

    def _request(self, rid, method, p):
        if method != "session/request_permission" or p.get("sessionId") != self.session:
            return self._refuse({"method": method, "id": rid})
        self._flush()
        now = p["toolCall"]
        act = self._merge(now)
        ids = {k: [o["optionId"] for o in p["options"] if o.get("kind") == k] for k in ("allow_once", "reject_once")}
        if len(ids["allow_once"]) != 1:
            raise ValueError("no single way to say yes once")
        ids = {k: v[0] for k, v in ids.items() if v}
        parts = act.get("content") or []
        diffs = [c for c in now.get("content") or [] if c.get("type") == "diff"]
        # The short file card only when this very request names every file. Anything more goes on the full card below.
        whole = diffs and len(diffs) == len(now["content"]) and all(self._known(d) for d in diffs) and self._repeats(act.get("rawInput"), diffs) and \
            {str(x.get("path")) for x in act.get("locations") or []} <= {c["path"] for c in diffs}
        if act.get("kind") == "edit" and whole:
            files = {}
            for c in diffs:
                files.setdefault(c["path"], []).append(c)
            self._files(rid, [self._change(path, some) for path, some in files.items()], str(act.get("title") or ""), ids=ids, item=now["toolCallId"])
            return
        said = [str(act.get("title") or "")] + [c["content"]["text"] if (c.get("content") or {}).get("type") == "text" else json.dumps(c, ensure_ascii=False) for c in parts]
        places = [str(x.get("path")) for x in act.get("locations") or []]
        raw = act.get("rawInput")
        given = raw if isinstance(raw, dict) else {}
        if self._guard({"rid": rid, "questions": None, "chat": None, "ids": ids}, places + private_files.places(given)):
            return
        run, name = act.get("kind") == "execute", act.get("title")
        plain = run and isinstance(raw, dict) and isinstance(name, str) and name.strip() and raw.get("CommandLine") == name and \
            set(raw) <= {"CommandLine", "WaitMsBeforeAsync", "toolSummary"}
        if raw is not None and not plain:       # plain: the command again, and how long to wait for it
            said.append(json.dumps(act["rawInput"], indent=2, ensure_ascii=False))
        card = self.words.card("Run this command?" if run else "Allow this step?", self._name(act), "\n\n".join([x for x in said if x] + places), (" This is all that %s says about it." % self.tool if len(said) == 1 and not places and raw is None else "").strip(),
                               str(given.get("CommandLine") or act.get("title") or "") if run else "", given.get("Cwd") if isinstance(given.get("Cwd"), str) else None)
        self._ask("a%s" % self._next(), {"rid": rid, "questions": None, "chat": None, "ids": ids, "item": now["toolCallId"]}, "approve", **dict(card, outside=any(self.words.where(x)[1] for x in places)))

    def _reply(self, asked, choice, answers):
        self.free = self.free or choice == "chat"
        ids = asked.get("ids") or {}
        pick = ids.get("reject_once" if choice == "deny" else "allow_once")
        if self.stopping or not pick:
            return self._result(asked["rid"], {"outcome": {"outcome": "cancelled"}})
        self._result(asked["rid"], {"outcome": {"outcome": "selected", "optionId": pick}})
