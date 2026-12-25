"""Gemini, through the open Agent Client Protocol (agentclientprotocol.com): Antigravity CLI (`agy acp`), which works
with a Google account or a key, or Gemini CLI (`gemini --acp`), which needs a key.

The chat only starts if the tool confirms that it is in its "default" mode, the one that asks before edits and commands.
"""
import json
import os

from describe import visible
from rpc import RpcChat

ASKING = "default"
SIGN_IN = -32000


class AcpChat(RpcChat):
    tool = "Gemini"
    version = {"jsonrpc": "2.0"}

    def __init__(self, *args, **more):
        super().__init__(*args, **more)
        self.agy = "agy" in os.path.basename(self.command or "")
        self.tool = "Antigravity CLI" if self.agy else "Gemini CLI"
        self.can_load, self.quiet, self.methods, self.tried = False, False, [], False
        self.said, self.acts, self.option = "", {}, None

    def _args(self):
        return [self.command, "acp"] if self.agy else [self.command, "--acp", "--approval-mode", ASKING]

    def _env(self):
        # With a key typed in the app, Gemini CLI gets a settings folder of its own, so the user's sign-in choice is left alone.
        return {"GEMINI_CLI_HOME": self._private_home()} if self.key and not self.agy else {}

    def _greet(self):
        self.tried = False
        self._call("initialize", {"protocolVersion": 1, "clientCapabilities": {}, "clientInfo": {"name": "daedalus", "title": "Daedalus", "version": "0.1"}}, self._greeted)

    def _greeted(self, result, error):
        if error or result.get("protocolVersion") != 1:
            return self._fail("%s would not start. An update may help." % self.tool, str((error or {}).get("message") or ""))
        self.can_load = bool((result.get("agentCapabilities") or {}).get("loadSession"))
        self.methods = [m.get("id") for m in result.get("authMethods") or []]
        self._sign_in() if self.key and self.agy else self._open()

    def _sign_in(self):
        self.tried = True
        self._call("authenticate", {"methodId": "gemini-api-key"}, lambda r, e: self._fail("Google did not accept that key.", str(e.get("message"))) if e else self._open())

    def _open(self):
        where = {"cwd": self.root, "mcpServers": []}
        if self.session and self.can_load:
            self.quiet = True       # it repeats the old messages, which the page already has
            self._call("session/load", dict(where, sessionId=self.session), self._opened)
        else:
            self._call("session/new", where, self._opened)

    def _opened(self, result, error):
        self.quiet = False
        if error:
            if error.get("code") == SIGN_IN and self.key and not self.tried and "gemini-api-key" in self.methods:
                return self._sign_in()
            if error.get("code") == SIGN_IN:
                return self._fail("Sign in first. Open a terminal, type %s, then come back." % "agy acp --login" if self.agy else "Gemini CLI needs a Gemini API key. Add one in the model menu.")
            return self._fail("%s could not open the chat." % self.tool, str(error.get("message")))
        self.session = result.get("sessionId") or self.session
        options = {o.get("category") or o.get("id"): o for o in result.get("configOptions") or [] if isinstance(o, dict) and o.get("type") == "select"}
        found = result.get("models") or {}
        if options.get("model"):
            self.option = options["model"]["id"]
            flat = [x for o in options["model"]["options"] for x in (o.get("options") or [o])]
            self.models = [{"id": x["value"], "name": str(x["name"]), "about": str(x.get("description") or ""), "more": False} for x in flat]
        else:
            self.models = [{"id": x["modelId"], "name": str(x["name"]), "about": str(x.get("description") or ""), "more": False} for x in found.get("availableModels") or []]
        mode = (result.get("modes") or {}).get("currentModeId") or (options.get("mode") or {}).get("currentValue")
        if mode == ASKING:
            return self._asks({}, None)
        self._call("session/set_mode", {"sessionId": self.session, "modeId": ASKING}, self._asks)

    def _asks(self, result, error):
        if error:
            return self._fail("%s did not confirm that it asks before it acts, so the app will not use it." % self.tool, str(error.get("message")))
        if self.model:
            self._switch(self.model)
        self._go()

    def _switch(self, model):
        if not model or not self.session:
            return

        def set_(result, error):
            if error:
                self.emit("error", text="That model is not available. The chat carries on with the one before.")
        if self.option:
            self._call("session/set_config_option", {"sessionId": self.session, "configId": self.option, "value": model}, set_)
        else:
            self._call("session/set_model", {"sessionId": self.session, "modelId": model}, set_)

    def _turn(self, text):
        self._call("session/prompt", {"sessionId": self.session, "prompt": [{"type": "text", "text": text}]}, self._ended)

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
            self.acts[u["toolCallId"]] = dict(u)
            self.emit("step", text=self._name(u), who="")
        elif kind == "tool_call_update":
            self._merge(u)
        elif (kind == "current_mode_update" and u.get("currentModeId") != ASKING) or \
                (kind == "config_option_update" and any(o.get("category") == "mode" and o.get("currentValue") != ASKING for o in u.get("configOptions") or [])):
            p, self.proc, self.ready = self.proc, None, False
            self._kill(p)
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

    def _request(self, rid, method, p):
        if method != "session/request_permission" or p.get("sessionId") != self.session:
            return self._refuse({"method": method, "id": rid})
        self._flush()
        act = self._merge(p["toolCall"])
        ids = {o["kind"]: o["optionId"] for o in p["options"] if o.get("kind") in ("allow_once", "reject_once")}
        if "allow_once" not in ids:
            raise ValueError("only offers more than one yes")
        parts = act.get("content") or []
        diffs = [c for c in parts if c.get("type") == "diff"]
        if act.get("kind") == "edit" and diffs and len(diffs) == len(parts):
            self._files(rid, [("Change" if c.get("oldText") else "Create", c["path"], "Before:\n%s\n\nAfter:\n%s" % (c["oldText"], c["newText"]) if c.get("oldText") else c["newText"]) for c in diffs], ids=ids)
            return
        said = [str(act.get("title") or "")] + [c["content"]["text"] if (c.get("content") or {}).get("type") == "text" else json.dumps(c, ensure_ascii=False) for c in parts]
        places = [str(x.get("path")) for x in act.get("locations") or []]
        if act.get("rawInput") is not None:
            said.append(json.dumps(act["rawInput"], indent=2, ensure_ascii=False))
        run = act.get("kind") == "execute"
        card = self.words.card("Run this command?" if run else "Allow this step?", self._name(act), "\n\n".join([x for x in said if x] + places), "It runs on this computer, as you." if run else "")
        self._ask("a%s" % self._next(), {"rid": rid, "questions": None, "chat": None, "ids": ids}, "approve", **dict(card, outside=any(self.words.where(x)[1] for x in places)))

    def _reply(self, asked, choice, answers):
        self.free = self.free or choice == "chat"
        ids = asked.get("ids") or {}
        pick = ids.get("reject_once" if choice == "deny" else "allow_once")
        if self.stopping or not pick:
            return self._result(asked["rid"], {"outcome": {"outcome": "cancelled"}})
        self._result(asked["rid"], {"outcome": {"outcome": "selected", "optionId": pick}})
