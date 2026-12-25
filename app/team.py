"""The agents you have, and how they look in the team view. The looks are kept in me/config/world.json."""
import json
import os
import re
from pathlib import Path

NAME = re.compile(r"[a-z_][a-z0-9-]{0,60}")
MOST = 60


def agents(root):
    """[{id, name, about, yours}] from the agent files, the same ones that scripts/sync-adapters.py reads."""
    out = []
    for folder, yours in (("core/agents", False), ("me/agents", True)):
        try:
            files = sorted((Path(root) / folder).glob("*.md"))
        except OSError:
            files = []
        for p in files:
            try:
                with p.open(encoding="utf-8") as f:
                    top = f.read(4000).split("\n---", 1)[0]
            except (OSError, ValueError):
                continue
            got = dict(re.findall(r"^(name|description): *(.+?) *$", top, re.M))
            if NAME.fullmatch(got.get("name", "")) and got["name"] not in [a["id"] for a in out]:
                words = " ".join(w if w in ("and", "of") else w.capitalize() for w in got["name"].split("-"))
                out.append({"id": got["name"], "name": words, "about": re.split(r"(?<=[.!?]) ", got.get("description", ""))[0][:200], "yours": yours})
    return out[:MOST]


def clean(d):
    """{"world": name, "looks": {world: {agent: {costume, skin, hair, colour}}}}, with anything strange left out. None if it is not that at all."""
    if not isinstance(d, dict) or not isinstance(d.get("world"), str) or not NAME.fullmatch(d["world"]) or not isinstance(d.get("looks"), dict):
        return None
    looks = {}
    for world, some in list(d["looks"].items())[:20]:
        if NAME.fullmatch(world) and isinstance(some, dict):
            looks[world] = {}
            for agent, look in list(some.items())[:MOST]:
                if NAME.fullmatch(agent) and isinstance(look, dict):
                    looks[world][agent] = {k: look[k] for k in ("skin", "hair", "colour") if type(look.get(k)) is int and 0 <= look[k] < 100}
                    if isinstance(look.get("costume"), str) and NAME.fullmatch(look["costume"]):
                        looks[world][agent]["costume"] = look["costume"]
    return {"world": d["world"], "looks": looks}


def load(root):
    try:
        got = clean(json.loads((Path(root) / "me" / "config" / "world.json").read_text(encoding="utf-8")))
    except (OSError, ValueError, RecursionError):
        got = None
    return got or {"world": "myth", "looks": {}}


def save(root, d):
    d = clean(d)
    if not d:
        return False
    p = Path(root) / "me" / "config" / "world.json"
    try:
        p.parent.mkdir(parents=True, exist_ok=True)
        new = p.with_suffix(".new")
        new.write_text(json.dumps(d, indent=1) + "\n", encoding="utf-8")
        os.replace(str(new), str(p))
        return True
    except OSError:
        return False
