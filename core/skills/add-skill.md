---
name: add-skill
description: Procedure for adding a skill (a reusable procedure) in me/skills/. Use when the user wants something repeatable written down, or after a task failed in a way a checklist would have prevented.
---

# Add a skill

Run as the Architect. All files go in `me/skills/`.

## When a skill is the right tool

- The task repeats, or has failed before, or has steps that are easy to skip.
- It is a procedure, not a role. A role with its own tools and files is an agent (`add-agent`).
- If it only applies to one agent and runs every time, put it in that agent's body instead.

## Steps

1. Pick a name: lowercase, digits, hyphens. It must equal the file name (`me/skills/<name>.md`).
2. Copy `core/templates/skill.md`.
3. Write the frontmatter:
   - `description`: what it does, then when to use it. Under 300 characters. Do not list the steps.
   - `manual: true` only if the skill has side effects (sends, publishes, deletes, spends). Manual skills run only when the user types the command.
4. Write the body in imperative sentences of 20 words or fewer. Keep it under 60 lines. Link to domain files for facts. Do not copy numbers or thresholds into the skill.
5. End with a "Done when" list of checks someone else can verify.
6. If the skill exists because of a logged mistake, cite the entry ID from `me/corrections.md`.
7. Run `python3 scripts/sync-adapters.py`, then `--check`. Show the output.
8. Test it once: give a fresh agent a realistic task with and without the skill. Record the result in an `Evidence:` line, or write `untested`.

## Done when

- Sync and `--check` exit 0, output shown
- The skill appears in `me/roster.md`
- It has a "Done when" list and an Evidence line (or `untested`)
