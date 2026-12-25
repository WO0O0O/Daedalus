#!/usr/bin/env python3
"""A stand-in for `codex app-server`, written from the published protocol. The message text decides what happens."""
import json
import os
import sys

args = sys.argv[1:]
if args == ["login", "status"]:
    sys.exit(0 if os.environ.get("FAKE_SIGNED_IN", "yes") == "yes" else 1)


def log(**o):
    with open(os.environ["FAKE_LOG"], "a") as f:
        f.write(json.dumps(o) + "\n")


log(args=args, home=os.environ.get("CODEX_HOME"), env=os.environ.get("OPENAI_API_KEY"))


def out(**o):
    sys.stdout.write(json.dumps(o) + "\n")
    sys.stdout.flush()


def read():
    line = sys.stdin.readline()
    if not line:
        sys.exit(0)
    o = json.loads(line)
    log(**{"in": o})
    return o


key, T = False, {"threadId": "thr", "turnId": "turn"}


def item(when, **i):
    out(method="item/" + when, params=dict(T, item=i))


def say(text):
    for x in (text[:4], text[4:]):
        out(method="item/agentMessage/delta", params=dict(T, itemId="m", delta=x))
    item("completed", type="agentMessage", id="m", text=text)


def ask(method, then=None, **p):
    out(id=900, method=method, params=dict(T, startedAtMs=1, **p))
    if then:
        out(**then)
    while True:
        o = read()
        if o.get("id") == 900 and "method" not in o:
            out(method="serverRequest/resolved", params={"threadId": "thr", "requestId": 900})
            return o.get("result") or {"error": o["error"]}


def patch(iid, *changes, **more):
    item("started", type="fileChange", id=iid, status="inProgress", changes=[{"path": p, "kind": k, "diff": d} for p, k, d in changes])
    return ask("item/fileChange/requestApproval", itemId=iid, **more).get("decision", "refused")


ADD, UP = {"type": "add"}, {"type": "update", "move_path": None}
while True:
    m = read()
    way, i, p = m.get("method"), m.get("id"), m.get("params") or {}
    if way == "initialize":
        out(id=i, result={"userAgent": "fake"})
    elif way == "account/login/start":
        key = p["apiKey"]
        out(id=i, **({"error": {"code": -1, "message": "bad key " + key}} if "wrong" in key else {"result": {"type": "apiKey"}}))
    elif way == "account/read":
        inside = key or os.environ.get("FAKE_SIGNED_IN", "yes") == "yes"
        out(id=i, result={"account": {"type": "chatgpt", "email": "someone@example.com"} if inside else None, "requiresOpenaiAuth": True})
    elif way == "model/list":
        out(id=i, result={"data": [{"id": "gpt-a", "model": "gpt-a", "displayName": "GPT A", "description": "Everyday", "hidden": False}, {"id": "h", "model": "h", "hidden": True}], "nextCursor": None})
    elif way in ("thread/start", "thread/resume"):
        out(id=i, result={"thread": {"id": "thr"}, "model": p.get("model") or "gpt-start"} if "odd" not in os.environ.get("FAKE_CODEX", "") else {"thread": 5})
    elif way == "turn/start":
        if p["input"][0]["text"] == "garbled":
            out(id=i, result={"turn": 5})
            read()
        out(id=i, result={"turn": {"id": "turn", "status": "inProgress"}})
        t, status, error = p["input"][0]["text"], "completed", None
        root = os.getcwd()
        if t.startswith("command"):
            item("started", type="commandExecution", id="c", command="rm x\u202e", cwd=root, status="inProgress")
            say(ask("item/commandExecution/requestApproval", itemId="c", command="rm x\u202e", cwd=root, reason="tidy up")["decision"])
        elif t.startswith("wide"):
            say(ask("item/commandExecution/requestApproval", itemId="c", command="ls", cwd="/", additionalPermissions={"write": "/etc"})["decision"])
        elif t.startswith("network"):
            say(ask("item/commandExecution/requestApproval", itemId="c", networkApprovalContext={"host": "evil.example.com", "protocol": "https"})["decision"])
        elif t.startswith("files"):
            say(" ".join([patch("f1", (root + "/me/a.md", ADD, "one")), patch("f2", (root + "/me/b.md", UP, "-x\n+y")), patch("f3", (root + "/me/c.md", ADD, "z"), (root + "/core/hooks/x.py", UP, "bad"))]))
        elif t.startswith("place"):
            say(ask("item/commandExecution/requestApproval", itemId="c", command="rm -rf *", cwd=root + "/me")["decision"])
        elif t.startswith("patch"):
            say(patch("f1", (root + "/me/a.md", ADD, "one"), then={"method": "item/fileChange/patchUpdated", "params": dict(T, itemId="f1", changes=[{"path": root + "/app/a.py", "kind": UP, "diff": "bad"}])}))
        elif t.startswith("grant"):
            say(patch("f1", (root + "/me/a.md", ADD, "one"), grantRoot="/"))
        elif t.startswith("move"):
            say(patch("f1", (root + "/me/a.md", {"type": "update", "move_path": root + "/app/a.py"}, "")))
        elif t.startswith("blind"):
            say(str(ask("item/fileChange/requestApproval", itemId="never-shown")))
        elif t.startswith("question"):
            q = {"id": "q1", "header": "Name", "question": "What should I call you?", "isOther": True, "isSecret": "secret" in t, "options": None}
            say(json.dumps(ask("item/tool/requestUserInput", itemId="q", questions=[q], isBlocking=True)))
        elif t.startswith("perms"):
            say(json.dumps(ask("item/permissions/requestApproval", itemId="p", permissions={"network": True})))
        elif t.startswith("strange"):
            say(json.dumps(ask("something/new")))
        elif t.startswith("slow"):
            while read().get("method") != "turn/interrupt":
                pass
            status = "interrupted"
        elif t.startswith("fail"):
            status, error = "failed", {"message": "usage limit, key " + str(key)}
        else:
            say("You said: " + t)
        out(method="turn/completed", params={"threadId": "thr", "turn": {"id": "turn", "status": status, "error": error}})
