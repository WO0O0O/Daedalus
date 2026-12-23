---
name: update-template
description: Pull template updates without touching the user's me/ folder, then resync. Use when the user asks to update, or when the changelog shows a new version.
manual: true
---

# Update from the template

Template files are owned by the template. `me/` is the user's. An update must never change `me/`.

## Why generated files need care

The template's own adapters (in `.claude/`, `.agents/`, `.codex/`, `.opencode/`) are tracked in git, so `/initial-setup` works on a fresh clone before the first sync. Sync then rewrites or removes some of them for each user (for example `model: opus` for a Max user, or a Starter skill switched off). Those edits are not user edits. Restore them before pulling, and regenerate them after.

Agents and skills the user created or copied from the library live in `me/`. Sync writes copies into the adapter folders. The `.gitignore` in each folder makes git ignore those copies. Sync rejects a `me/` name that matches a template agent or skill, unless it says `overrides: true`. Library agents and skills keep their names, because the library is not active by itself.

## Steps

1. Dirty check. Run `git status --short -- . ':!me' ':!.claude' ':!.agents' ':!.codex' ':!.opencode'`. Generated paths and `me/` are ignored on purpose. If anything is listed, stop and ask the user what to do. They should not have edited template files (see ownership in `AGENTS.md`).
2. Check `.claude/settings.json`: run `git status --short -- .claude/settings.json`. If it shows changes, the user edited a template file. Show `git diff -- .claude/settings.json | head -n 40`, offer to move those lines into `.claude/settings.local.json` (git ignores it), and ask before doing so. Do not continue until it is clean.
3. Find the template remote: `upstream` if it exists (backup is enabled), otherwise `origin`. Run `git remote -v` to check. Call it `<remote>`.
4. Run `git fetch <remote>` and `git log HEAD..<remote>/main --oneline | head -n 30`. Show the user the list and the matching `CHANGELOG.md` entries (`git diff HEAD <remote>/main -- CHANGELOG.md | head -n 80`).
5. Ask before merging (gate 1: this changes the working copy). Advise a backup of `me/` first if the user has no private backup.
6. Restore generated tracked files: `git checkout -- .claude/agents .claude/skills .agents/skills .codex/agents .opencode/agents`. If git says a path is unknown, the copy is older than that folder: leave that path out. This only reverts per-user rewrites (step 8 recreates them). It does not touch `.claude/settings.json` or `me/`.
7. Run `git pull --no-rebase --no-edit <remote> main`. The options matter: after a backup the user has commits of their own, and a plain `git pull` stops.
   - Conflict in a template file: the user edited it. Do not resolve silently. Show the conflict, propose moving their change into `me/`, and ask.
   - Error "untracked working tree files would be overwritten" naming a file in an adapter folder: check that it has the GENERATED header. If so, delete only that file and retry the pull. If not, it is the user's own file: ask.
   - The template now uses the name of a user's agent or skill: git may replace the generated copy without a message. Nothing is lost, because the source is in `me/`. Step 8 rejects the clash; help the user rename theirs, or add `overrides: true`.
8. Run `python3 scripts/sync-adapters.py`, then `python3 scripts/sync-adapters.py --check`. Show both outputs. Sync restores the per-user rewrites (such as the model line).
9. Read the new changelog entries for steps marked "action required". Do them or list them for the user.
10. Offer a Reviewer pass if agents or gates changed.

## Done when

- `git status --short -- . ':!me' ':!.claude' ':!.agents' ':!.codex' ':!.opencode'` shows nothing
- `me/` is unchanged (git ignores it, so `git status` never lists it; check against the backup if in doubt)
- Sync and `--check` exit 0, output shown
