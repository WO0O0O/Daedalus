#!/usr/bin/env python3
"""Behaviour tests for core/hooks/secrets-guard.py. Fake secrets are built at runtime so this file holds none."""
import json
import subprocess
import sys
from pathlib import Path

GUARD = Path(__file__).resolve().parent.parent / "core" / "hooks" / "secrets-guard.py"
fails = 0


def run(payload):
    p = subprocess.run([sys.executable, str(GUARD)], input=json.dumps(payload), capture_output=True, text=True)
    return p.returncode


def case(name, payload, want):
    global fails
    got = run(payload)
    ok = got == want
    fails += 0 if ok else 1
    print("%s  %s (exit %d, want %d)" % ("ok  " if ok else "FAIL", name, got, want))


aws = "AK" + "IA" + "ZZZZ1234ABCD5678"
gh = "gh" + "p_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"
pk = "-----BEGIN " + "RSA PRIVATE KEY-----"
generic = "api_key = " + "Zk3Jd9Qw8Lm2Xv7Rt5Yp1Nb4"
val = "Zk3Jd9Qw8Lm2Xv7Rt5Yp1Nb4"
prefixed = ["OPENAI_API_KEY=", "DB_PASSWORD=", "AWS_SECRET_ACCESS_KEY=", "GITHUB_TOKEN=", "export STRIPE_SECRET_KEY=",
            "MY_APP_TOKEN: "]

case("aws key in Write", {"tool_name": "Write", "tool_input": {"file_path": "a.txt", "content": "k=" + aws}}, 2)
case("github token in Edit", {"tool_name": "Edit", "tool_input": {"file_path": "a.md", "new_string": gh}}, 2)
case("private key block", {"tool_name": "Write", "tool_input": {"file_path": "k.pem", "content": pk}}, 2)
case("generic assignment", {"tool_name": "Write", "tool_input": {"file_path": "c.py", "content": generic}}, 2)
for assign in prefixed:
    case("prefixed name: " + assign.strip(), {"tool_name": "Write", "tool_input": {"file_path": "c.py", "content": assign + val}}, 2)
case("prefixed placeholder allowed", {"tool_name": "Write", "tool_input": {"file_path": "a.md", "content": "OPENAI_API_KEY=your_key_here_placeholder_12345"}}, 0)
case("prefixed short value allowed", {"tool_name": "Write", "tool_input": {"file_path": "a.md", "content": "GITHUB_TOKEN=short"}}, 0)
case("word ending in token, no assignment", {"tool_name": "Write", "tool_input": {"file_path": "a.md", "content": "The csrf_token is checked."}}, 0)
case("secret in Bash command", {"tool_name": "Bash", "tool_input": {"command": "echo " + aws + " > x"}}, 2)
case("secret in MultiEdit", {"tool_name": "MultiEdit", "tool_input": {"file_path": "a", "edits": [{"new_string": gh}]}}, 2)
case("real .env value", {"tool_name": "Write", "tool_input": {"file_path": "/p/.env", "content": "DB_URL=postgres-local-value-1\n"}}, 2)
case("env example allowed", {"tool_name": "Write", "tool_input": {"file_path": "/p/.env.example", "content": "DB_URL=your-value-here\n"}}, 0)
case("placeholder allowed", {"tool_name": "Write", "tool_input": {"file_path": "a.md", "content": "api_key = YOUR_API_KEY_GOES_HERE_12345"}}, 0)
case("plain prose allowed", {"tool_name": "Write", "tool_input": {"file_path": "a.md", "content": "Use an environment variable for the token."}}, 0)
case("Read tool ignored", {"tool_name": "Read", "tool_input": {"file_path": "a"}}, 0)
case("malformed payload fails open", "not a dict", 0)

sys.exit(1 if fails else 0)
