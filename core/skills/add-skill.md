---
name: add-skill
description: Add a skill (a reusable procedure) in me/skills/, or turn library packs and Starter skills on or off. Use when the user wants something repeatable written down, or after a task failed in a way a checklist would have prevented.
---

# Add a skill

Run as the Architect. All files go in `me/skills/`.

## When a skill is the right tool

- The task repeats, or has failed before, or has steps that are easy to skip.
- It is a procedure, not a role. A role with its own tools and files is an agent (`add-agent`).
- If it only applies to one agent and runs every time, put it in that agent's body instead.

## Steps

1. Look in `core/library/skills/` first. If one fits, turn it on (below) and stop.
2. Pick a name: lowercase, digits, hyphens. It must equal the file name (`me/skills/<name>.md`). Say what the task is, because some tools show the model only the name. Avoid built-in command names such as `code-review`, `plan` or `init`: yours would replace them.
3. Copy `core/templates/skill.md`.
4. Write the frontmatter:
   - `description`: what it does, then when to use it. Under 300 characters. Do not list the steps.
   - `manual: true` only if the skill has side effects (sends, publishes, deletes, spends). Manual skills run only when the user types the command.
5. Write the body in imperative sentences of 20 words or fewer. Keep it under 60 lines. Link to domain files for facts. Do not copy numbers or thresholds into the skill.
6. End with a "Done when" list of checks someone else can verify.
7. If the skill exists because of a logged mistake, cite the entry ID from `me/corrections.md`.
8. Run `python3 scripts/sync-adapters.py`, then `--check`. Show the output.
9. Test it once: give a fresh agent a realistic task with and without the skill. Record the result in an `Evidence:` line, or write `untested`.

## Turn library skills on or off

- List a pack: `grep -l "^pack: everyday" core/library/skills/*.md`. Packs: `everyday`, `money`, `career-learning`, `writing-marketing`, `code`, `files-data`.
- On: `cp -n core/library/skills/<name>.md me/skills/`, then sync. No edits are needed.
- Off: ask, delete `me/skills/<name>.md`, then sync.
- Every active skill takes a little context in every session. Turn on what the user will use.

## Turn a Starter skill off or on

The five Starter skills have `starter: true` in `core/skills/`. Do not edit or delete those files.

- Off: add the name on its own line in `me/config/skills-off.txt` (create it if needed), then sync.
- On again: remove the line, then sync.
- Start a new session so the tool reads the change.

## Done when

- Sync and `--check` exit 0, output shown
- The skill appears in `me/roster.md`
- It has a "Done when" list and an Evidence line (or `untested`)
