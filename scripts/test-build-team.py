#!/usr/bin/env python3
"""Behaviour tests for scripts/build-team.py. Each case runs in its own copy of the template."""
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
fails = 0


def case(name, ok, seen=""):
    global fails
    fails += not ok
    print("%s  %s%s" % ("ok  " if ok else "FAIL", name, "" if ok else "  " + str(seen)[:600]))


def run(d, answers):
    (d / "me" / "config").mkdir(parents=True, exist_ok=True)
    (d / "me" / "config" / "setup.json").write_text(answers if isinstance(answers, str) else json.dumps(answers), encoding="utf-8")
    p = subprocess.run([sys.executable, "scripts/build-team.py", "me/config/setup.json"], cwd=str(d), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, universal_newlines=True)
    return p.returncode, p.stdout


with tempfile.TemporaryDirectory() as t:
    def copy(n):
        d = Path(t) / str(n)
        d.mkdir()
        for x in ("core", "scripts", ".claude", ".agents", ".codex", ".opencode"):
            shutil.copytree(str(ROOT / x), str(d / x))
        (d / "me").mkdir()
        shutil.copy(str(ROOT / "me" / "README.md"), str(d / "me" / "README.md"))
        return d

    d = copy(1)
    code, said = run(d, {"name": "Mum <b>|\n# x", "situation": "Retired", "help": ["food", "hobby", "nope"], "words": "I like roses.\n# My knee hurts.", "off_limits": ["me/diary", 5]})
    me, profile = d / "me", (d / "me" / "profile.md").read_text()
    case("builds from what they want help with", code == 0 and sorted(p.stem for p in (me / "agents").glob("*.md")) == ["hobbies-and-wellbeing", "home-and-travel"], said)
    case("setup is done", "setup: done" in (me / "AGENTS.md").read_text())
    case("a name cannot break the file", "- **Call me:** Mum b # x\n" in profile, profile)
    case("their own words are quoted", "> I like roses.\n> # My knee hurts.\n" in profile)
    agent = (me / "agents" / "home-and-travel.md").read_text()
    case("the copy is theirs", "library: true" not in agent and "Customise (Architect)" not in agent and "## About Mum" in agent and "Library template" not in agent, agent[-400:])
    case("off-limits list", (me / "config" / "off-limits.txt").read_text().endswith("\nme/diary\n"))
    check = subprocess.run([sys.executable, "scripts/sync-adapters.py", "--check"], cwd=str(d), stdout=subprocess.PIPE, universal_newlines=True)
    case("sync agrees", check.returncode == 0 and (d / ".claude" / "agents" / "home-and-travel.md").exists(), check.stdout)
    before = {p: p.read_bytes() for p in me.rglob("*") if p.is_file() and p.name != "setup.json"}
    code, said = run(d, {"agents": ["writer"]})
    case("it never builds over a finished team", code == 1 and "already set up" in said and all(p.read_bytes() == b for p, b in before.items()), said)

    d = copy(2)
    every = [p.stem for p in (ROOT / "core" / "library").glob("*.md")]
    code, said = run(d, {"agents": every, "replies": "detailed"})
    case("all %d agents at once" % len(every), code == 0 and len(list((d / "me" / "agents").glob("*.md"))) == len(every), said)
    sys.path.insert(0, str(ROOT / "scripts"))
    import importlib
    b = importlib.import_module("build-team")
    case("every agent has skills that exist", all((ROOT / "core" / "library" / "skills" / (s + ".md")).exists() for x in b.SKILLS.values() for s in x) and set(b.SKILLS) | {"investing-analyst"} == set(every), set(every) ^ set(b.SKILLS))
    case("everyone is described in plain words", set(b.PEOPLE) == set(every))
    case("every choice leads to someone", all(x in every for h in b.HELP for x in h[3]) and len({h[0] for h in b.HELP}) == len(b.HELP))

    d = copy(3)
    (d / "me" / "agents").mkdir()
    (d / "me" / "agents" / "writer.md").write_text((ROOT / "core" / "library" / "writer.md").read_text().replace("library: true\n", "") + "\nmine\n")
    code, said = run(d, {"agents": ["writer"]})
    case("a file that is already there stays", code == 0 and (d / "me" / "agents" / "writer.md").read_text().endswith("\nmine\n"), said)

    # a first try that failed at the last step, then other answers
    d = copy(5)
    good = (d / "scripts" / "sync-adapters.py").read_text()
    (d / "scripts" / "sync-adapters.py").write_text("raise SystemExit('disk full')")
    code, said = run(d, {"agents": ["writer"], "name": "Dan", "off_limits": ["me/diary"]})
    case("a failed check is said, and setup is not done", code == 1 and "last check failed" in said and "setup: done" not in ((d / "me" / "AGENTS.md").read_text() if (d / "me" / "AGENTS.md").exists() else ""), said)
    (d / "scripts" / "sync-adapters.py").write_text(good)
    code, said = run(d, {"agents": ["writer"], "name": "Sam", "words": "ask me", "off_limits": ["me/diary", "me/My @home"]})
    case("a private folder added later is not dropped", code == 0 and (d / "me" / "config" / "off-limits.txt").read_text().splitlines()[1:] == ["me/diary", "me/My @home"], said)
    case("and it says which answers were not used", "me/profile.md" in said, said)
    d = copy(6)
    code, said = run(d, {"agents": ["writer"], "name": "@~/x", "words": "@~/secret.txt and (@me/a.md)\nmail me at a.b@example.com"})
    text = (d / "me" / "profile.md").read_text()
    case("an @ in their words cannot load a file", "@~" not in text and "@me" not in text and "a.b@example.com" in text, text)

    d = copy(4)
    key = "sk-ant-" + "a1B2" * 8
    for name, bad in (("nobody chosen", {"help": []}), ("a key in the words", {"help": ["food"], "words": "it is " + key}), ("not JSON", "{"), ("not answers", [1])):
        code, said = run(d, bad)
        case("refused in words: " + name, code == 1 and "Traceback" not in said and key not in said and not (d / "me" / "agents").exists(), said)
print("FAILED: %d" % fails if fails else "all passed")
sys.exit(1 if fails else 0)
