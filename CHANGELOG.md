# Changelog

Newest first. Ask the Architect to update (`update-template`). It restores generated files, pulls, and resyncs. Manual fallback: `git pull upstream main` (if you enabled backup) or `git pull` (no backup), then `python3 scripts/sync-adapters.py`. Entries marked "action required" need a step from you.

## Unreleased

- New skill `audit-agent-system` and read-only script `scripts/inventory-agents.py`: audit agents, skills and reachability, score prompts, find skill gaps, and return a ranked change plan. The Architect procedure table lists it. The README now lists all 8 skills.
- The no-self-grading rule is now non-relaxable, like the Reviewer's read-only rule (`AGENTS.md`, `change-safety-gate`, Architect).
- `.env` Read denies now cover prod, dev, preview and docker names; `core/hooks/README.md` states what the deny list does not cover.
- `scripts/check-public.sh`: exits 2 on zero scanned files, counts skipped binaries and fails on a text-extension file it cannot scan, scans commit messages and annotated tags for emails.

## 0.1.0 (2026-11-26)

First public version.

- Core `architect` and `reviewer` agents.
- Skills: `initial-setup`, `add-agent`, `add-skill`, `enable-private-backup`, `change-safety-gate`, `update-template`, `log-correction`.
- Starter library (off by default): career coach, project builder, research analyst, investing analyst (research only), learning tutor, data science.
- `scripts/sync-adapters.py` generates `.claude/` from `core/` and `me/`.
- Secrets hook for Claude Code and a git check for other runtimes.
- Docs and three case studies.
