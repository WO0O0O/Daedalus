---
name: add-agent
description: Procedure for adding or changing an agent in me/agents/. Use when the user asks for a new role, wants a library agent activated, or wants an agent's behaviour changed.
---

# Add or change an agent

Run as the Architect. All files go in `me/`.

## Decide first

1. What job does the agent own, and who does that job today (the user, the main session, another agent)?
2. Does an existing agent already cover most of it? If yes, extend that one.
3. Does it need its own tools, files or checks? If no, it is a skill or a rule, not an agent.

## Steps

1. Pick a semantic kebab-case name (`resume-tailor`, not `agent2`). It must equal the file name. Avoid names tools already use: `default`, `worker`, `explorer`, `build`, `plan`, `general`, `explore`.
2. Start from the library file in `core/library/` if one fits, otherwise from `core/templates/agent.md`. Copy it to `me/agents/<name>.md`. Remove `library: true`. If the agent names library skills, offer to turn them on (`add-skill`).
3. Fill the frontmatter:
   - `description`: what it does, then when to use it. One or two sentences. The main session routes from this line.
   - `tools`: the fewest from `read, search, list, write, shell, web, ask, skill`. Give `shell` only if it must run commands. Give `write` only if it must change files.
   - `model`: `light`, `standard` or `heavy`. Default `standard`.
   - `pin`: `true` to create a `/<name>` pin command.
4. Fill the body. Required sections: Purpose, Read before acting (the files it opens first), Method, Hard rules, Output format, Handoff.
5. Put the agent's facts in `me/domains/<domain>/`, not in the agent file. Link to them.
6. If the agent touches finance, publishing, spending, deleting or credentials, copy the relevant gate rule into its hard rules and name the approval step.
7. If the agent reviews work, set `reviewer: true` and give it `read, search, list` only.
8. Run `python3 scripts/sync-adapters.py` and show the output. Run it again with `--check`.
9. Count active agents. At 5 or more, propose a Router/Planner agent (do not add it without a yes).
10. Hand the new files to the Reviewer in a separate turn.

## Turn an agent off

Ask first, then delete `me/agents/<name>.md` and run sync. It disappears from every tool. A library agent can be copied again later, but the user's own edits are lost. Leave `me/domains/` alone.

## Done when

- Sync and `--check` exit 0, output shown
- `me/roster.md` lists the agent
- The Reviewer has run, or the user declined, in their words
