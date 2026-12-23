---
name: enable-private-backup
description: Back up me/ to the user's own private GitHub repository and keep template updates working. Use only when the user has said yes to a private backup.
manual: true
---

# Enable private backup

Why: `me/` is ignored by git and lives only on this computer. A private repo protects it from disk loss.

This skill pushes data off the computer. Gate 1 applies: get a clear yes from the user before step 5 and before every push.

## Before you start

1. Run `git remote -v`. Expect `origin` to point at the public template.
2. Run `gh auth status`. If `gh` is missing or not logged in, stop. Give the user the manual steps from the list below and let them run them.
3. Tell the user: the new repo must be private. Confirm the repo name with them. Suggested: `daedalus-me`.

## Steps

1. Rename the template remote and disable pushes to it:
   - `git remote rename origin upstream`
   - `git remote set-url --push upstream DISABLED`
2. Create the private repo and set it as `origin`, without pushing:
   - `gh repo create <name> --private --source=. --remote=origin`
3. Un-ignore `me/` in this copy. Append to the end of `.gitignore`, below the line `# user additions below`:
   - `!/me/*`
   Template updates never edit that part of the file.
4. Install the push check. Create `.git/hooks/pre-push` containing:
   ```sh
   #!/bin/sh
   exec bash "$(git rev-parse --show-toplevel)/core/hooks/git-secrets-check.sh" pre-push
   ```
   Then `chmod +x .git/hooks/pre-push` (git runs hook files directly, so the hook file itself needs the exec bit; the script it calls is run with `bash`).
5. Run `bash core/hooks/git-secrets-check.sh me`. Show the output. Fix or remove anything it flags. Ask the user before the first push.
6. After a yes: `git add me .gitignore`, commit with a plain message, `git push -u origin main`.
7. Tell the user that the generated copies of their agents (`.claude/`, `.agents/`, `.codex/`, `.opencode/`) are not in the backup. On a new computer, sync makes them again from `me/`.
8. Tell the user how updates work now: ask the Architect to update (`update-template`). It restores generated files, pulls from `upstream`, and resyncs. Manual fallback after a backup: `git checkout -- .claude/agents .claude/skills .agents/skills .codex/agents .opencode/agents`, then `git pull --no-rebase --no-edit upstream main`, then `python3 scripts/sync-adapters.py`. Their `me/` is not touched.

## Manual steps for users without `gh`

Create an empty private repository on GitHub. Then run steps 1, 3 and 4 above. Replace step 2 with `git remote add origin <your-new-repo-url>`.

## Done when

- `git remote -v` shows `upstream` with push set to `DISABLED`, and `origin` pointing at the user's private repo
- `.git/hooks/pre-push` exists and is executable
- The secrets scan of `me/` passed, output shown
- Nothing was pushed without a yes
