@AGENTS.md

# Claude Code extras

- Skills in `.claude/skills/` and agents in `.claude/agents/` are generated from `core/` and `me/`. Do not edit them. Run `python3 scripts/sync-adapters.py`.
- `/initial-setup` starts the first-run interview. Use the `AskUserQuestion` tool for multiple-choice questions.
- `/<agent-name>` pins the session to that agent (skills generated from the roster).
- `.claude/settings.json` registers the secrets hook. Put personal settings in `.claude/settings.local.json` (ignored by git).
- Model choice comes from `me/config/models.conf`. The fallback is Sonnet. Do not use Opus unless that file says so.
- Hooks and settings changes need the user's yes. Never edit `.claude/settings.json` for a personal need.
