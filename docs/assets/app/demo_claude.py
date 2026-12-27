#!/usr/bin/env python3
"""A stand-in for `claude`, only for the pictures in the README. It costs nothing and sends nothing. The example is made up."""
import json
import os
import sys
import time

if sys.argv[1:3] == ["auth", "status"]:
    print(json.dumps({"loggedIn": True}))
    sys.exit(0)
LIST = """# Shopping list

Three easy dinners for two, no nuts.

| Dinner | You need |
|---|---|
| Lemon chicken tray bake | Chicken thighs, 2 lemons, potatoes, green beans |
| Spinach and egg curry | Eggs, spinach, onion, tinned tomatoes, rice |
| Salmon with peas | 2 salmon fillets, frozen peas, new potatoes |

## Already in the cupboard

- Olive oil, garlic, curry powder
- Half a bag of rice
"""


def out(o):
    sys.stdout.write(json.dumps(o) + "\n")
    sys.stdout.flush()


def add(kind, **more):
    out({"type": "assistant", "parent_tool_use_id": None, "message": {"content": [dict({"type": kind}, **more)]}})


def write(path, text):
    path = os.path.join(os.getcwd(), path)
    out({"type": "control_request", "request_id": "r1", "request": {"subtype": "can_use_tool", "tool_name": "Write", "input": {"file_path": path, "content": text}, "permission_suggestions": []}})
    for line in sys.stdin:
        o = json.loads(line)
        if o["type"] == "control_response":
            if o["response"]["response"]["behavior"] == "allow":
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, "w", encoding="utf-8") as f:
                    f.write(text)
            return


for line in sys.stdin:
    m = json.loads(line)
    if m["type"] == "control_request":
        out({"type": "control_response", "response": {"subtype": "success", "request_id": m["request_id"], "response": {"models": [{"value": "default", "displayName": "Default", "description": ""}]}}})
    if m["type"] != "user":
        continue
    said = m["message"]["content"]
    out({"type": "system", "subtype": "init", "session_id": "demo"})
    if "dinners" in said:
        add("tool_use", id="t0", name="Read", input={"file_path": os.path.join(os.getcwd(), "me/profile.md")})
        add("tool_use", id="t1", name="Task", input={"subagent_type": "home-and-travel"})
        add("text", text="Here are three easy dinners, all without nuts:\n\n1. **Lemon chicken tray bake**, 45 minutes and one tin to wash\n2. **Spinach and egg curry**, 25 minutes\n3. **Salmon with peas and new potatoes**, 20 minutes\n\nYou already have rice and curry powder. Shall I save the shopping list?")
        write("me/domains/household/shopping-list.md", LIST)
        add("text", text="Saved. You can find it under **Your files**.")
    elif "garden" in said:
        add("tool_use", id="t2", name="Task", input={"subagent_type": "hobbies-and-wellbeing"})
        time.sleep(600)
    out({"type": "result", "subtype": "success", "is_error": False, "result": ""})
