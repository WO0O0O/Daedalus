# Runtimes

| Runtime | Status | Entry file | Agents | Skills | Hooks |
|---|---|---|---|---|---|
| Claude Code | First-class, tested | `CLAUDE.md` (imports `AGENTS.md`) | `.claude/agents/` (generated) | `.claude/skills/` (generated) | `.claude/settings.json` |
| Codex CLI | Supported, UNVERIFIED | `AGENTS.md` | Read `core/agents/*.md` and `me/agents/*.md` as role files | Read `core/skills/*.md` | Git hooks and sandbox settings |
| OpenCode + Ollama, or Claude Code on a local endpoint | Best effort, UNVERIFIED | `AGENTS.md` | Same as Codex | Same as Codex | Git hooks |

Plain Markdown in `core/` and `me/` is the single source. Only Claude Code needs the sync script.

## Claude Code

1. Install Claude Code, then run `claude` inside the cloned folder.
2. Type `/initial-setup`.
3. Questions appear as multiple-choice pop-ups.
4. Check the plan in `/status` or your account page. Tell the Architect which plan you have. It writes model tiers to `me/config/models.conf`.

Models: Pro plans use Sonnet for the Architect and agents, Haiku for light tasks. On Max, the Architect may use Opus if you say so. The fallback is Sonnet. Opus is never the default.

## Codex CLI

1. Install Codex CLI and run `codex` in the cloned folder. It reads `AGENTS.md`.
2. Say: "Run the initial setup from core/skills/initial-setup.md." The questions come as numbered lists in chat.
3. There is no generated adapter. To use an agent, say "act as the research-analyst in me/agents/research-analyst.md". Run one role at a time.
4. Models: set them with Codex's own configuration and `/model`-style commands. Daedalus does not write Codex model settings.
5. Safety: keep the approval mode on (do not use a mode that runs commands unasked) and keep the sandbox on. Use the git hook from `core/hooks/README.md`.

## Local models

1. Run a model server (for example Ollama) and point OpenCode, or Claude Code with a local endpoint, at it.
2. Use `AGENTS.md` as the entry file.
3. Small local models follow long instructions poorly. Expect to use fewer agents, shorter files and more explicit steps. Review output more.
4. Models: configure in the tool. Daedalus does not set them.

## What is not verified

- A fresh-clone run of `/initial-setup` in a new Claude Code session has not been recorded yet.
- Whether subagents can use the question tool (`AskUserQuestion`) is not verified. The setup skill runs in the main session for that reason.
- Whether a missing `@`-import file is ignored silently is not verified. Sync creates the `me/` files so imports resolve.
- Codex CLI and local-model behaviour is untested.

Update this page when you verify any of these.
