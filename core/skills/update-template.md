---
name: update-template
description: Pull template updates without touching the user's me/ folder, then resync. Use when the user asks to update, or when the changelog shows a new version.
manual: true
---

# Update from the template

Template files are owned by the template. `me/` is the user's. An update must never change `me/`.

## Why generated files need care

`.claude/agents/*.md` and `.claude/skills/*/SKILL.md` are tracked in git, so `/initial-setup` works on a fresh clone before the first sync. Sync then rewrites some of them for each user (for example `model: opus` for a Max user). Those edits are not user edits. Restore them before pulling, and regenerate them after. Do not gitignore `.claude/skills`: the skill must exist before the first sync.

Agents and skills the user created live in `me/`. Sync writes untracked copies under `.claude/`. Sync rejects a `me/` agent or skill whose name matches a template agent or skill, so a future template file cannot collide with a user's file. (Starter library agents are copied into `me/agents/` on purpose and are allowed to keep their names.)

## Steps

1. Dirty check. Run `git status --short -- . ':!me' ':!.claude'`. Generated paths and `me/` are ignored on purpose. If anything is listed, stop and ask the user what to do. They should not have edited template files (see ownership in `AGENTS.md`).
2. Check `.claude/settings.json`: run `git status --short -- .claude/settings.json`. If it shows changes, the user edited a template file. Show `git diff -- .claude/settings.json | head -n 40`, offer to move those lines into `.claude/settings.local.json` (git ignores it), and ask before doing so. Do not continue until it is clean.
3. Find the template remote: `upstream` if it exists (backup is enabled), otherwise `origin`. Run `git remote -v` to check. Call it `<remote>`.
4. Run `git fetch <remote>` and `git log HEAD..<remote>/main --oneline | head -n 30`. Show the user the list and the matching `CHANGELOG.md` entries (`git diff HEAD <remote>/main -- CHANGELOG.md | head -n 80`).
5. Ask before merging (gate 1: this changes the working copy). Advise a backup of `me/` first if the user has no private backup.
6. Restore generated tracked files: `git checkout -- .claude/agents .claude/skills`. This only reverts per-user rewrites (step 8 recreates them). It does not touch `.claude/settings.json` or `me/`.
7. Run `git pull <remote> main`.
   - Conflict in a template file: the user edited it. Do not resolve silently. Show the conflict, propose moving their change into `me/`, and ask.
   - Error "untracked working tree files would be overwritten" naming a file under `.claude/agents/` or `.claude/skills/`: that is a generated copy of a user agent or skill whose name the template now uses. Tell the user, delete only the named generated file, and retry the pull. Step 8 will then reject the clashing `me/` name; help the user rename it.
8. Run `python3 scripts/sync-adapters.py`, then `python3 scripts/sync-adapters.py --check`. Show both outputs. Sync restores the per-user rewrites (such as the model line).
9. Read the new changelog entries for steps marked "action required". Do them or list them for the user.
10. Offer a Reviewer pass if agents or gates changed.

## Done when

- `git status --short -- . ':!me' ':!.claude'` shows nothing
- `me/` is unchanged (git ignores it, so `git status` never lists it; check against the backup if in doubt)
- Sync and `--check` exit 0, output shown
