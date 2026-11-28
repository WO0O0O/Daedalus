#!/usr/bin/env python3
"""Read-only inventory and skill-reachability table for the generated Claude Code adapters.

Reads frontmatter of .claude/agents/*.md and .claude/skills/*/SKILL.md. Writes nothing.
Standard library only (Python 3.8+). Used by the audit-agent-system skill.

Usage: python3 scripts/inventory-agents.py [--root PATH]
Exit codes: 0 report printed, 2 adapters missing (run scripts/sync-adapters.py first).
"""
import argparse
import re
import sys
from pathlib import Path

DESC_LIMIT = 300  # template rule for descriptions (core/skills/add-skill.md)


def frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", text.replace("\r\n", "\n"), re.S)
    if not m:
        return None, text
    meta = {}
    for line in m.group(1).splitlines():
        key, sep, val = line.partition(":")
        if sep and not line.startswith(" "):
            meta[key.strip()] = val.strip().strip("\"'")
    return meta, m.group(2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=str(Path(__file__).resolve().parent.parent))
    root = Path(ap.parse_args().root)
    agent_dir, skill_dir = root / ".claude" / "agents", root / ".claude" / "skills"
    if not agent_dir.is_dir() or not skill_dir.is_dir():
        print("FAIL: %s or %s missing. Run: python3 scripts/sync-adapters.py" % (agent_dir, skill_dir))
        return 2

    flags, skills, agents = [], {}, {}
    for d in sorted(p for p in skill_dir.iterdir() if p.is_dir()):
        f = d / "SKILL.md"
        meta, body = frontmatter(f.read_text(encoding="utf-8")) if f.is_file() and f.stat().st_size else (None, "")
        if not meta:
            skills[d.name] = (None, 0)
            flags.append("skill %s: empty or no frontmatter" % d.name)
            continue
        skills[d.name] = (meta, body.count("\n"))
        desc = meta.get("description", "")
        manual = meta.get("disable-model-invocation") == "true"
        if meta.get("name") != d.name:
            flags.append("skill %s: name differs from folder" % d.name)
        if len(desc) > DESC_LIMIT and d.name not in agent_names(agent_dir):
            flags.append("skill %s: description %d chars (limit %d)" % (d.name, len(desc), DESC_LIMIT))
        if not manual and not re.search(r"use (when|before|for|after)", desc.lower()):
            flags.append("skill %s: auto skill with no 'Use when' trigger" % d.name)
    for f in sorted(agent_dir.glob("*.md")):
        meta, body = frontmatter(f.read_text(encoding="utf-8"))
        if meta:
            agents[f.stem] = (meta, body)
        else:
            flags.append("agent %s: no frontmatter" % f.stem)

    print("## Agents (%d)" % len(agents))
    print("| agent | model | tools | body lines |")
    print("|---|---|---|---|")
    for n, (m, b) in agents.items():
        print("| %s | %s | %s | %d |" % (n, m.get("model", "-"), m.get("tools", "(inherits all)")[:60], b.count("\n")))

    print("\n## Skills (%d)" % len(skills))
    print("| skill | mode | desc chars | body lines |")
    print("|---|---|---|---|")
    for n, (m, lines) in skills.items():
        mode = "EMPTY" if m is None else ("manual" if m.get("disable-model-invocation") == "true" else "auto")
        print("| %s | %s | %d | %d |" % (n, mode, len(m.get("description", "")) if m else 0, lines))

    print("\n## Reachability")
    print("| agent | Skill tool | named skills in body |")
    print("|---|---|---|")
    for n, (m, b) in agents.items():
        tools = m.get("tools")
        has = (not tools) or "Skill" in [t.strip() for t in tools.split(",")]
        cited = sorted(s for s, (sm, _) in skills.items() if sm and s != n
                       and re.search(r"(?<![\w-])%s(?![\w-])" % re.escape(s), b))
        print("| %s | %s | %s |" % (n, "yes" if has else "no", ", ".join(cited) or "-"))
        if has and not cited:
            flags.append("agent %s has the Skill tool but names no skill in its body" % n)
    print("\nNote: manual skills cannot be called by an agent. A skill an agent never names may never fire.")
    print("\n## Flags (%d)" % len(flags))
    for x in flags:
        print("- " + x)
    return 0


def agent_names(agent_dir):
    return {p.stem for p in agent_dir.glob("*.md")}


if __name__ == "__main__":
    sys.exit(main())
