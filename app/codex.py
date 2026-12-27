"""ChatGPT, through OpenAI's Codex and its documented app-server (developers.openai.com/codex/app-server).

Built from the documentation and the published message types. The read-only sandbox and the "untrusted" policy mean
that Codex asks before it changes a file or runs anything but simple reading commands.
"""
import json
import subprocess
from pathlib import Path

from describe import visible
from rpc import RpcChat


def signed_in(command):
    try:
        return subprocess.run([command, "login", "status"], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20).returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return None


class CodexChat(RpcChat):
    tool = "Codex"
    asks_to_read = True
    other_keys = ("CODEX_API_KEY", "CODEX_ACCESS_TOKEN")
    key_in_env = False      # it gets the key by message. From the environment, it would copy it into a file

    def __init__(self, *args, **more):
        super().__init__(*args, **more)
        self.turn, self.items = None, {}

    def _args(self):
        # A key typed in the app is kept in memory by Codex too, in a settings folder of its own.
        return [self.command] + (["-c", 'cli_auth_credentials_store="ephemeral"'] if self.key else []) + ["app-server"]

    def _env(self):
        return {"CODEX_HOME": self._private_home()} if self.key else {}

    def _greet(self):
        self._call("initialize", {"clientInfo": {"name": "daedalus", "title": "Daedalus", "version": "0.1"}}, self._greeted)

    def _greeted(self, result, error):
        if error:
            return self._fail("Codex would not start.", str(error.get("message")))
        self._notify("initialized", {})
        if self.key:
            return self._call("account/login/start", {"type": "apiKey", "apiKey": self.key[1]}, self._logged_in)
        self._logged_in({}, None)

    def _logged_in(self, result, error):
        if error:
            return self._fail("OpenAI did not accept that key.", str(error.get("message")))
        self._call("account/read", {"refreshToken": False}, self._account)

    def _account(self, result, error):
        if error or (result.get("requiresOpenaiAuth") and not result.get("account")):
            return self._fail("Codex is not signed in. Open a terminal, type codex login, then come back.")
        self._call("model/list", {"limit": 50}, self._listed)

    def _listed(self, result, error):
        self.models = [{"id": x["model"], "name": str(x.get("displayName") or x["model"]), "about": str(x.get("description") or ""), "more": False}
                       for x in result.get("data") or [] if not x.get("hidden")]
        rules = {"cwd": self.root, "approvalPolicy": "untrusted", "approvalsReviewer": "user", "sandbox": "read-only"}      # no model here: the reply then names the account's own default
        if self.session:
            self._call("thread/resume", dict(rules, threadId=self.session, excludeTurns=True), self._opened)
        else:
            self._call("thread/start", rules, self._opened)

    def _opened(self, result, error):
        if error:
            return self._fail("Codex could not open the chat.", str(error.get("message")))
        self.session, self.first = result["thread"]["id"], self.first or result.get("model")
        self._go()

    def _turn(self, text):
        params = {"threadId": self.session, "input": [{"type": "text", "text": text}] + [{"type": "localImage", "path": str(Path(self.root) / p)} for p in self.pictures], "approvalPolicy": "untrusted", "sandboxPolicy": {"type": "readOnly"}}
        if self.model or self.first:        # Codex keeps the last one it was given, so always say which
            params["model"] = self.model or self.first

        def begun(result, error):
            if error:
                return self._done(error="That did not start.", detail=str(error.get("message")))
            self.turn = result["turn"]["id"]
            if self.stopping:
                self._interrupt()
        self._call("turn/start", params, begun)

    def _interrupt(self):
        if self.turn:
            self._call("turn/interrupt", {"threadId": self.session, "turnId": self.turn})

    # ---- messages from codex
    def _event(self, method, p):
        if p.get("threadId") not in (None, self.session):
            return
        if method == "item/agentMessage/delta":
            self._delta(str(p["delta"]))
        elif method == "item/started":
            i = p["item"]
            if i["id"] in self.items:
                self._changed(i["id"])
            self.items[i["id"]] = i
            step = self._step(i)
            if step:
                self.block = None
                self.emit("step", text=step, who="")
        elif method == "item/completed":
            i = p["item"]
            self.items.pop(i["id"], None)
            if i["type"] == "agentMessage" and i.get("text"):
                self._text(i["text"])
        elif method == "item/fileChange/patchUpdated":
            self.items.setdefault(p["itemId"], {"type": "fileChange"})["changes"] = p["changes"]
            self._changed(p["itemId"])
        elif method == "serverRequest/resolved":
            for k, a in list(self.waiting.items()):
                if a["rid"] == p.get("requestId"):
                    self._withdraw(k)
        elif method == "turn/started":
            self.turn = p["turn"]["id"]
        elif method == "turn/completed":
            t, self.turn, self.items = p["turn"], None, {}
            if self.busy:
                failed = t["status"] == "failed"
                self._done(t["status"] == "interrupted", "That did not finish." if failed else None, str((t.get("error") or {}).get("message") or "") if failed else "")

    def _step(self, i):
        kind = i["type"]
        if kind == "commandExecution":
            return self.words.step("Bash", {"command": i.get("command") or ""})
        if kind == "fileChange":
            return "Change " + ", ".join(self.words.where(c["path"])[0] for c in i["changes"][:5]) + (" and more" if len(i["changes"]) > 5 else "")
        if kind == "mcpToolCall":
            return "Use %s from %s" % (visible(i.get("tool")), visible(i.get("server")))
        if kind == "webSearch":
            return self.words.step("WebSearch", {"query": i.get("query") or ""})
        return {"collabToolCall": "Pass this to a helper", "imageView": "Look at a picture", "contextCompaction": "Shorten what it remembers"}.get(kind)

    def _request(self, rid, method, p):
        if p.get("threadId") not in (None, self.session):
            return self._refuse({"method": method, "id": rid})
        says = visible(p.get("reason") or "")
        if says == "command failed; retry without sandbox?":
            says = "This command failed in the read-only sandbox. Run it again without the sandbox?"
        if method == "item/commandExecution/requestApproval":
            known = {"threadId", "turnId", "itemId", "startedAtMs", "approvalId", "environmentId", "reason", "command", "cwd", "commandActions",
                     "proposedExecpolicyAmendment", "proposedNetworkPolicyAmendments", "availableDecisions", "kind", "networkApprovalContext"}
            net, odd = p.get("networkApprovalContext"), {k: v for k, v in p.items() if k not in known and v is not None}
            place, outside = self.words.where(p["cwd"]) if p.get("cwd") else ("", False)
            if net:
                card = self.words.card("Connect to this address?", "Connect to %s" % net["host"], json.dumps(net, indent=2) + ("\n\n" + p["command"] if p.get("command") else ""))
            elif p.get("command") and p.get("kind", "command") == "command":
                card = self.words.card("Run this command?", self.words.step("Bash", {"command": p["command"]}), p["command"], "", p["command"], p.get("cwd"))
            else:
                card = self.words.card("Allow this step?", "Allow a step", json.dumps(p, indent=2, ensure_ascii=False))
            if place not in ("", "."):
                card["note"] = (card["note"] + " It starts in %s." % place).strip()
            if odd:
                card["open"] = True
                card["detail"] += "\n\nIt also asks for:\n" + visible(json.dumps(odd, indent=2, ensure_ascii=False))
            self._ask("a%s" % self._next(), {"rid": rid, "questions": None, "chat": None}, "approve", **dict(card, says=says[:300], outside=outside))
        elif method == "item/fileChange/requestApproval":
            verbs = {"add": "Create", "delete": "Delete", "update": "Change"}
            changes = []
            for c in self.items[p["itemId"]]["changes"]:
                changes.append((verbs[c["kind"]["type"]], c["path"], str(c["diff"])))
                if c["kind"].get("move_path"):
                    changes.append(("Move to", c["kind"]["move_path"], ""))
            if p.get("grantRoot"):
                raise ValueError("asks for more than these files")
            self._files(rid, changes, says, item=p["itemId"])
        elif method == "item/tool/requestUserInput":
            qs = p["questions"]
            names = [q["question"] for q in qs]
            if not names or len(set(names)) != len(names) or any(q.get("isSecret") for q in qs):
                raise ValueError("cannot show these questions")
            shown = [{"question": q["question"], "header": str(q.get("header") or ""), "multi": False,
                      "options": [{"label": o["label"], "description": str(o.get("description") or "")} for o in q.get("options") or []]} for q in qs]
            self._ask("a%s" % self._next(), {"rid": rid, "questions": names, "ids": [q["id"] for q in qs], "chat": None}, "question", questions=shown)
        elif method == "item/permissions/requestApproval":
            self.emit("step", text="Asked for wider access. The app refused.", who="")
            self._result(rid, {"permissions": {}, "scope": "turn"})
        else:
            self._refuse({"method": method, "id": rid})

    def _reply(self, asked, choice, answers):
        if asked["questions"] is not None:
            given = {i: {"answers": [answers[q]]} for i, q in zip(asked["ids"], asked["questions"])} if answers else {}
            return self._result(asked["rid"], {"answers": given})
        self.free = self.free or choice == "chat"
        self._result(asked["rid"], {"decision": "decline" if choice == "deny" else "accept"})
