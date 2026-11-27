# Hooks

A hook is code the tool runs for you, so a rule holds even when the model forgets it.

| File | Runtime | What it does |
|---|---|---|
| `secrets-guard.py` | Claude Code (PreToolUse) and any runtime (`--scan`) | Blocks writes that contain keys, tokens or private keys. Scans folders on demand. |
| `git-secrets-check.sh` | Any runtime that uses git | Runs the same scan on `me/`, staged files or the whole tree. Used as the pre-push check for a private backup. |

## Claude Code

`.claude/settings.json` registers `secrets-guard.py` on `Write`, `Edit`, `MultiEdit` and `Bash`. It also denies reading `.env` and the common `.env.<name>` files (local, development, production, staging, test, prod, dev, preview, docker); `.env.example` stays readable because deny rules cannot be re-allowed, so the list is explicit. Other `.env.*` names are NOT covered by the Read deny, and a Bash command such as `cat .env` bypasses Read denies. The write-side secrets guard is the backstop, and the real control is keeping secrets out of the folder. It is template-owned. Put your own hook settings in `.claude/settings.local.json`, which git ignores.

Test it: `python3 scripts/test-secrets-guard.py`.

Override for one session (human only): launch the tool with `DAEDALUS_SECRETS_GUARD_OFF=1`. Text inside a command never turns the guard off.

## Codex CLI and local models

These runtimes have no assumed equivalent of a pre-tool hook here (UNVERIFIED for newer Codex versions; check its documentation). Use these instead:

1. Install the git hook: create `.git/hooks/pre-commit` containing `#!/bin/sh` and the line `exec bash core/hooks/git-secrets-check.sh staged`, then `chmod +x .git/hooks/pre-commit`. The script itself is always run with `bash`.
2. Keep the tool's sandbox and approval mode on (see `docs/runtimes.md`).
3. Keep `.env` out of the folder the agent can read, or in `.gitignore` at least.
4. Ask the agent to run `python3 core/hooks/secrets-guard.py --scan me` before any push.

## Limits

The guard matches common key formats. It does not catch every secret. It fails open on a malformed payload so a bug cannot lock you out. The real control is not giving agents secrets in the first place.
