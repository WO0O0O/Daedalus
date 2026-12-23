# Adding agents and skills

You do not edit files yourself. Tell the Architect what you want. It does the file work, runs sync and checks the result.

## Asking for an agent

Say what job you want done and what the agent should know. Examples:

- "I want an agent that tailors my CV to a job description. My CV is in `me/domains/career/inbox/`."
- "Activate the research analyst and point it at my reading list."
- "Turn on the money pack."
- "Turn off the humanizer skill."
- "Remove the marketer."
- "Make the tutor shorter and stricter."

The Architect will ask only what it needs, then follow the `add-agent` procedure (`core/skills/add-agent.md`).

## Agent or skill?

| Use an agent when | Use a skill when |
|---|---|
| The role needs its own tools, files or checks | A procedure repeats or has steps that get skipped |
| You want to hand it whole tasks | It is a checklist an agent runs |
| It needs a different model tier | It has no role of its own |

If a rule applies to everything, it goes in `me/AGENTS.md`. If it must hold even when the model forgets, it is a hook.

## File format

Agents and skills are Markdown with a small header.

```markdown
---
name: resume-tailor
description: Tailors a CV to a job description. Use for any application.
tools: read, search, list, write
model: standard
pin: true
---

# Resume Tailor
...body: purpose, files to read first, method, hard rules, output, handoff...
```

| Key | Meaning |
|---|---|
| `name` | kebab-case, equals the file name |
| `description` | what it does, then when to use it (the router reads this) |
| `tools` | neutral list: `read, search, list, write, shell, web, ask, skill` |
| `model` | `light`, `standard` or `heavy` (mapped by `me/config/models.conf`) |
| `pin` | `false` to skip the `/<name>` pin command |
| `reviewer` | `true` limits the tools to `read, search, list` |
| `manual` (skills) | `true` means only the user can trigger it (use for side effects; see `docs/runtimes.md` for the exception) |
| `starter` (template skills) | `true` means it is on by default and can be switched off |
| `pack`, `library`, `credit` | labels in the library. Sync ignores them |

Files live in `me/agents/` and `me/skills/`. Library agents to copy from are in `core/library/`, and library skills in `core/library/skills/`.

## Turning things on and off by hand

| To... | Do this, then run sync |
|---|---|
| Turn on a library agent | `cp core/library/writer.md me/agents/` |
| Turn on one library skill | `cp core/library/skills/meal-planning.md me/skills/` |
| Turn on a pack | `cp $(grep -l "^pack: money" core/library/skills/*.md) me/skills/` |
| Turn off or delete any of those | delete the file from `me/agents/` or `me/skills/` |
| Turn off a Starter skill | add its name to `me/config/skills-off.txt`, one name per line |
| Turn a Starter skill on again | remove that line |

Copying over a file you changed loses your changes. Updates never touch your copies, so a library fix reaches you only if you copy the file again.

Try not to reuse a template name. An override (`overrides: true`) is written into a file that git tracks, so it could be committed by mistake. A new name is always ignored by git.

## After any change

```bash
python3 scripts/sync-adapters.py
python3 scripts/sync-adapters.py --check
```

The first writes the files for each tool (`.claude/`, `.agents/`, `.codex/`, `.opencode/`) and `me/roster.md`. The second exits 1 if anything is out of date. The Architect runs both and shows you the output.

## Good habits

- Few agents. Add one when a role has its own tools, context or checks.
- Least privilege: give `write` and `shell` only when needed.
- Put facts in `me/domains/`, not in the agent file.
- Log mistakes with the `log-correction` skill. Promote a repeated mistake into the agent's hard rules.
- Ask for a Reviewer pass after a big change.
- Start a new session after a sync, so the tool sees new agents and skills.
