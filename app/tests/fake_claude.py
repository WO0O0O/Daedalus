#!/usr/bin/env python3
"""A stand-in for `claude`, so the tests cost nothing. It speaks the same JSON lines, driven by the message text."""
import json
import os
import sys
import time

args = sys.argv[1:]
if args[:2] == ["auth", "status"]:
    print(json.dumps({"loggedIn": os.environ.get("FAKE_SIGNED_IN", "yes") == "yes", "email": "someone@example.com"}))
    sys.exit(0)
with open(os.environ["FAKE_LOG"], "a") as f:
    f.write(json.dumps({"args": args}) + "\n")


def out(o):
    sys.stdout.write(json.dumps(o) + "\n")
    sys.stdout.flush()


def read():
    line = sys.stdin.readline()
    if not line:
        sys.exit(0)
    o = json.loads(line)
    with open(os.environ["FAKE_LOG"], "a") as f:
        f.write(json.dumps({"in": o}) + "\n")
    return o


def say(text, parent=None):
    if not parent:
        out({"type": "stream_event", "event": {"type": "content_block_start", "content_block": {"type": "text"}}})
        for i in range(0, len(text), 7):
            out({"type": "stream_event", "event": {"type": "content_block_delta", "delta": {"type": "text_delta", "text": text[i:i + 7]}}})
    out({"type": "assistant", "parent_tool_use_id": parent, "message": {"content": [{"type": "text", "text": text}]}})


def use(name, given, uid="t1", parent=None):
    out({"type": "assistant", "parent_tool_use_id": parent, "message": {"content": [{"type": "tool_use", "id": uid, "name": name, "input": given}]}})


def ask(name, given, suggestions=None, rid="r1"):
    out({"type": "control_request", "request_id": rid, "request": {"subtype": "can_use_tool", "tool_name": name, "input": given, "permission_suggestions": suggestions or []}})
    while True:
        o = read()
        if o["type"] == "control_response" and o["response"]["request_id"] == rid:
            return o["response"].get("response") or {"behavior": "error"}


def done(**more):
    out(dict({"type": "result", "subtype": "success", "is_error": False, "result": ""}, **more))


QUESTIONS = [{"question": "How do you want to choose your agents?", "header": "Agents", "multiSelect": False, "options": [
    {"label": "Recommend for me", "description": "Picks a few from your goals"}, {"label": "Start small", "description": "One agent and one skill pack"}]},
    {"question": "Which packs?", "header": "Packs", "multiSelect": True, "options": [{"label": "Everyday", "description": "Meals, trips, meetings"}, {"label": "Money", "description": "Bills and contracts"}]}]
EDITS = [{"type": "addDirectories", "directories": ["/"], "destination": "session"}, {"type": "setMode", "mode": "acceptEdits", "destination": "session"}]
while True:
    m = read()
    if m["type"] == "control_request" and m["request"]["subtype"] == "initialize":
        out({"type": "control_response", "response": {"subtype": "success", "request_id": m["request_id"], "response": {"account": {"email": "someone@example.com"}, "models": [
            {"value": "default", "displayName": "Default (recommended)", "description": "Big 5"}, {"value": "small", "displayName": "Small 5", "description": "Fast"},
            {"value": "opus", "displayName": "Opus 5", "description": "Clever", "overflow": True}, {"value": "old", "displayName": "Old 4", "description": "Older", "overflow": True}]}}})
    if m["type"] == "control_request" and m["request"]["subtype"] == "set_model":
        out({"type": "control_response", "response": {"subtype": "success", "request_id": m["request_id"], "response": {}}})
    if m["type"] != "user":
        continue
    t = m["message"]["content"]
    out({"type": "system", "subtype": "init", "session_id": "x"})
    if t.startswith("write"):
        use("Write", {"file_path": "me/budget.md", "content": "# Budget\n"})
        r = ask("Write", {"file_path": "me/budget.md", "content": "# Budget\n"}, EDITS)
        say("Saved." if r["behavior"] == "allow" else "Not saved.")
        done()
    elif t.startswith("bash"):
        r = ask("Bash", {"command": "echo hi\u202e; rm x", "description": "Say hello"},
                [{"type": "addRules", "behavior": "allow", "destination": "localSettings", "rules": [{"toolName": "Bash", "ruleContent": "echo hi"}]}])
        say(r["behavior"])
        done()
    elif t.startswith("question"):
        r = ask("AskUserQuestion", {"questions": QUESTIONS})
        say("You said: " + json.dumps(r.get("updatedInput", {}).get("answers")))
        done()
    elif t.startswith("strange"):
        out({"type": "control_request", "request_id": "s1", "request": {"subtype": "something_new"}})
        out({"type": "control_request", "request_id": "s2", "request": {"subtype": "can_use_tool", "tool_name": "AskUserQuestion", "input": {"questions": "?"}}})
        read()
        read()
        say("ok")
        done()
    elif t.startswith("cancel"):
        out({"type": "control_request", "request_id": "c1", "request": {"subtype": "can_use_tool", "tool_name": "Bash", "input": {"command": "ls"}}})
        out({"type": "control_cancel_request", "request_id": "c1"})
        say("moved on")
        done()
    elif t.startswith("slow"):
        out({"type": "stream_event", "event": {"type": "content_block_start", "content_block": {"type": "text"}}})
        out({"type": "stream_event", "event": {"type": "content_block_delta", "delta": {"type": "text_delta", "text": "Working"}}})
        while read()["type"] != "control_request":
            pass
        done(subtype="error_during_execution", is_error=True, result=None)
    elif t.startswith("stuck"):
        while True:
            time.sleep(1)
    elif t.startswith("crash"):
        sys.stderr.write("it broke\n")
        sys.exit(3)
    elif t.startswith("helper"):
        use("Task", {"subagent_type": "reviewer", "prompt": "p"}, "h1")
        ask("Write", {"file_path": "me/budget.md", "content": "# Budget\n"}, EDITS)
        done()
    elif t.startswith("agent"):
        use("Task", {"subagent_type": "money-and-admin", "prompt": "p"}, "a1")
        use("Read", {"file_path": "me/profile.md"}, "a2", parent="a1")
        say("inner words", parent="a1")
        say("Done.")
        done()
    elif t.startswith("rich"):
        say("# Plan\n\n**Bold** and `code` <img src=x onerror=alert(1)>\n\n| A | B |\n|---|---|\n| 1 | £2 |\n\n- one\n- two\n  - inner\n\n"
            "[site](https://example.com/a) [bad](javascript:alert(1)) ![p](https://example.com/p.png)\n\n```\n<script>alert(1)</script>\n```")
        done()
    else:
        say("You said: " + t)
        done()
