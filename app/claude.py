"""Claude Code. Approval requests arrive on the same channel because of `--permission-prompt-tool stdio`. The Agent
SDK works this way, but the public CLI reference does not describe `stdio`, so check this file against new releases.
Tested with Claude Code 2.1.352.
"""
import json
import re
import subprocess

from chat import SAID_NO, Chat
from describe import title, visible

LABEL_MAX = 60


def signed_in(command):
    """Yes, no or unknown. The account details in the answer stay here."""
    try:
        p = subprocess.run([command, "auth", "status"], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                           stderr=subprocess.DEVNULL, timeout=20)
        got = json.loads(p.stdout.decode("utf-8", "replace")).get("loggedIn")
    except (OSError, ValueError, AttributeError, subprocess.TimeoutExpired):
        return None        # an older version, or no answer: let the user try
    return got if isinstance(got, bool) else None


NOW = ("opus", "sonnet", "haiku", "fable")       # the newest of each family: always in the first list, also when Claude Code would fold them away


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


class ClaudeChat(Chat):
    tool = "Claude Code"
    other_keys = ("ANTHROPIC_AUTH_TOKEN", "CLAUDE_CODE_OAUTH_TOKEN")

    def __init__(self, *args, **more):
        super().__init__(*args, **more)
        self.moved = False      # has a command gone to another folder? Then short paths may mean something else
        self.started, self.agents, self.models, self.trouble = False, {}, None, ""

    def restore(self, chat_id, about, events):
        super().restore(chat_id, about, events)
        self.started = bool(self.session)

    def _args(self):
        args = [self.command, "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
                "--include-partial-messages", "--permission-prompt-tool", "stdio", "--permission-mode", "default",
                # The user's global allow rules are left out, so an approval here never depends on them.
                "--setting-sources", "project,local", "--resume" if self.started else "--session-id", self.id]
        return args + (["--model", self.model] if self.model else [])

    def _control(self, name, **request):
        self._write({"type": "control_request", "request_id": name, "request": request})

    def ask_models(self):
        """Start, ask which models this account can use, and say nothing else. It costs nothing."""
        self._start()
        self._control("models", subtype="initialize")

    def _switch(self, model):
        self._control("model", subtype="set_model", model=model or "default")

    def _interrupt(self):
        self._control("stop", subtype="interrupt")

    def _begin(self, text):
        self._write({"type": "user", "message": {"role": "user", "content": text}})

    def _reply(self, asked, choice, answers):
        reply = {"behavior": "allow", "updatedInput": asked["input"]}
        if choice == "deny":
            reply = {"behavior": "deny", "message": SAID_NO}
        elif answers:
            reply["updatedInput"] = dict(asked["input"], answers=answers)
        elif choice == "chat":
            reply["updatedPermissions"] = asked["chat"][0]
        self._write({"type": "control_response", "response": {"subtype": "success", "request_id": asked["rid"], "response": reply}})

    def _refuse(self, m):
        """A request we could not read. Never leave it hanging, and never say yes."""
        if m.get("type") == "control_request" and m.get("request_id"):
            self._write({"type": "control_response", "response": {"subtype": "error", "request_id": m["request_id"],
                                                                  "error": "This app cannot answer that request."}})

    def _handle(self, m):
        kind, inner = m.get("type"), m.get("parent_tool_use_id")
        if kind == "system" and m.get("subtype") == "init":
            self.started, self.session = True, self.id
        elif kind == "control_response":
            r = m["response"]
            if r.get("request_id") == "models":
                self.models = [{"id": x["value"], "name": str(x["displayName"]), "about": str(x.get("description") or ""), "more": bool(x.get("overflow")) and str(x["value"]) not in NOW}
                               for x in (r.get("response") or {}).get("models") or []]
                self.cond.notify_all()
            elif r.get("request_id") == "model" and r.get("subtype") == "error":
                self._model_refused()
        elif kind == "stream_event" and not inner:
            e = m["event"]
            if e["type"] == "content_block_start" and e["content_block"]["type"] == "text":
                self.block = None
            elif e["type"] == "content_block_delta" and e["delta"]["type"] == "text_delta":
                self._delta(e["delta"]["text"])
        elif kind == "assistant":
            for b in m["message"]["content"]:
                if b["type"] == "tool_use" and b["name"] in ("Task", "Agent"):
                    self.helpers[b["id"]] = str((b.get("input") or {}).get("subagent_type") or "helper")[:60]
                if b["type"] == "text" and not inner:
                    self._text(b["text"])
                elif b["type"] == "tool_use":
                    given = b.get("input") or {}
                    if b["name"] in ("Task", "Agent"):
                        self.agents[b["id"]] = visible(title(given.get("subagent_type") or "helper"))
                    if b["name"] == "Bash" and re.search(r"\b(cd|chdir|pushd|popd)\b", str(given.get("command"))):
                        self.moved = True
                    if b["name"] != "AskUserQuestion":
                        self.emit("step", text=self.words.step(b["name"], given), who=self.agents.get(inner, ""))
        elif kind == "user" and isinstance((m.get("message") or {}).get("content"), list):
            for b in m["message"]["content"]:
                if isinstance(b, dict) and b.get("type") == "tool_result":
                    self.helpers.pop(b.get("tool_use_id"), None)
        elif kind == "control_request":
            r = m["request"]
            if r.get("subtype") != "can_use_tool" or not isinstance(r.get("input"), dict):
                return self._refuse(m)
            self._permission(m["request_id"], r)
        elif kind == "control_cancel_request":
            self._withdraw(m.get("request_id"))
        elif kind == "result":
            failed = m.get("is_error") and not self.stopping
            self._done(self.stopping, "That did not finish." if failed else None, " ".join(str(x) for x in [m.get("result") or m.get("subtype") or ""] + (m.get("errors") if isinstance(m.get("errors"), list) else [])))

    def _permission(self, rid, r):
        tool, given = str(r["tool_name"]), r["input"]
        if tool == "AskUserQuestion":
            shown = [{"question": q["question"], "header": str(q.get("header") or ""), "multi": bool(q.get("multiSelect")),
                      "options": [{"label": o["label"], "description": str(o.get("description") or "")} for o in q["options"]]}
                     for q in given["questions"]]
            names = [q["question"] for q in shown]
            if not names or len(set(names)) != len(names) or not all(isinstance(n, str) for n in names):
                raise ValueError("unreadable question")
            return self._ask(rid, {"rid": rid, "input": given, "questions": names, "chat": None}, "question", questions=shown)
        if self._guard({"rid": rid, "input": given, "questions": None}, [given[k] for k in ("file_path", "notebook_path", "path") if isinstance(given.get(k), str)]):
            return
        card = self.words.ask(tool, given, self.moved)
        extra = None if card["outside"] or card["cut"] else for_this_chat(
            tool, r.get("permission_suggestions"), self.words.mine(given.get("file_path") or "/"))
        self._ask(rid, {"rid": rid, "input": given, "questions": None, "chat": extra}, "approve", chat=extra[1] if extra else "",
                  **{k: v for k, v in card.items() if k != "cut"})
