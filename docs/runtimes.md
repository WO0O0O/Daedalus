# Runtimes

| Runtime | Status | Entry file | Agents | Skills | Reviewer is read-only |
|---|---|---|---|---|---|
| Claude Code | Tested | `CLAUDE.md` (imports `AGENTS.md`) | `.claude/agents/*.md` | `.claude/skills/` | Enforced by its tool list |
| Codex CLI | Setup run once with Codex 0.180, by a test script. Agents and skills not checked one by one | `AGENTS.md` | `.codex/agents/*.toml` | `.agents/skills/` | **Not enforced.** An instruction only |
| OpenCode | Files checked, never run (UNVERIFIED) | `AGENTS.md` | `.opencode/agents/*.md` | `.claude/skills/` and `.agents/skills/` | Set by permission rules (UNVERIFIED) |
| Any other tool | Best effort | `AGENTS.md` | Read `core/agents/*.md` and `me/agents/*.md` as role files | Read `core/skills/*.md` and `me/skills/*.md` | Not enforced |

Plain Markdown in `core/` and `me/` is the single source. `python3 scripts/sync-adapters.py` writes the files for every tool. Start a new session after a sync, so the tool sees the change.

## How each setting carries over

| In the source file | Claude Code | Codex CLI | OpenCode |
|---|---|---|---|
| `tools` | Only the listed tools | Stated in the text. Not enforced | Missing tools are denied. MCP tools are not limited, except for read-only agents |
| `reviewer: true` | Read, search and list only | Also turns off apps, plugins and permission requests | Everything denied except read, search and list |
| `model` tier | From `me/config/models.conf` | Not written. Uses your session's model | Not written. Uses your session's model |
| `manual: true` | Only you can start it | Only you can start it (`agents/openai.yaml`) | Version 2: hidden from the model. Version 1: **no equivalent**, so the model can start it |
| `max-turns` | Yes | Not written | Not written |
| Pin an agent | `/name` | `$name` | Version 2: `@name`. Or ask in words |
| Off-limits files | Yes, with a hook | A written rule. Asks in the browser app | A written rule |
| Secrets hook | Yes | No. Use the git hook | No. Use the git hook |

Manual skills still ask before they send, publish, delete or spend, because gate 1 is in `AGENTS.md`.

## Claude Code

1. Install Claude Code, then run `claude` inside the cloned folder.
2. Type `/initial-setup`.
3. Questions appear as multiple-choice pop-ups.
4. Check the plan in `/status` or your account page. Tell the Architect which plan you have. It writes model tiers to `me/config/models.conf`.

Models: Pro plans use Sonnet for the Architect and agents, Haiku for light tasks. On Max, the Architect may use Opus if you say so. The fallback is Sonnet. Opus is never the default.

Names: a skill of yours replaces a built-in command with the same name. That is why the review skill here is called `review-code-changes`, and `/code-review` still runs the built-in one.

## Codex CLI

1. Install Codex CLI and run `codex` in the cloned folder. It reads `AGENTS.md`.
2. Type `$initial-setup`. The questions come as numbered lists in chat.
3. Ask for an agent by name: "Use the research-analyst agent to...".
4. **Skills:** by default, recent versions show the model only skill names, not descriptions. If a skill does not start by itself, type `$` and pick it, or set `omit_skill_descriptions = false` under `[features]` in `~/.codex/config.toml`.
5. **Models:** set them in Codex. Daedalus does not write Codex model settings.
6. **Safety:** keep approvals and the sandbox on. Use the git hook from `core/hooks/README.md`.

**The Reviewer in Codex.** Codex gives a custom agent the same sandbox as the session that starts it. An agent file cannot make it stricter. So the Reviewer is told not to write, but it could. To enforce it, switch the session to read-only with `/permissions` before you ask for a review, or run the review in a second session started with `codex --sandbox read-only`. Then check that `git status` shows no new changes.

## OpenCode

1. Run `opencode` in the cloned folder. It reads `AGENTS.md`.
2. Say: "Read AGENTS.md and run the initial setup in core/skills/initial-setup.md." This should work on both versions (UNVERIFIED). On version 2 you can also type `@initial-setup`. The model cannot find that skill by itself there, because it is manual.
3. Ask for an agent by name, or type `@` and pick it.
4. **Permissions:** OpenCode runs shell commands without asking unless you change that. Set shell commands to `ask` in your own OpenCode settings. Daedalus does not write that file.
5. **Versions:** the agent files use the version 1 `permission` format. Version 1 reads it directly. The version 2 docs say it still translates that format. The newer format would be ignored by version 1, which would remove the Reviewer's limits.
6. The same skill is in two folders that OpenCode reads. The text is identical, so either copy is fine. Version 1 may log a duplicate name.

## Local models

1. Run a model server (for example Ollama) and point OpenCode, or Claude Code with a local endpoint, at it.
2. Small local models follow long instructions poorly. Start with one or two agents and no extra packs. Turn off Starter skills you do not use. Check the output more.
3. Models: configure in the tool. Daedalus does not set them.

## Sources

Read on 2026-12-23. These tools change often, so check again if something does not work.

- Codex skills: https://developers.openai.com/codex/skills
- Codex agents: https://developers.openai.com/codex/subagents
- OpenCode agents: https://opencode.ai/docs/agents/ and version 1: https://opencode.ai/v1/docs/agents
- OpenCode skills: https://opencode.ai/docs/skills/
- OpenCode version 1 to 2: https://opencode.ai/docs/migrate-v1
- Claude Code skills: https://code.claude.com/docs/en/skills

## What is not verified

- Codex CLI and OpenCode: the generated files were parsed and checked against the docs above. On 2026-12-25 the first-time setup was run in Codex 0.180, by a test script that used the browser app's chat code. No session has been run in OpenCode.
- Whether Codex accepts hyphens in agent names, and ignores the extra `disable-model-invocation` line in a skill, is assumed. The docs do not say.
- Whether OpenCode version 2 translates the Reviewer's `"*": deny` rule in the right order is not tested.
- A fresh-clone run of `/initial-setup` in a new Claude Code session has not been recorded yet.
- Whether subagents can use the question tool (`AskUserQuestion`) is not verified. The setup skill runs in the main session for that reason.
- Whether a missing `@`-import file is ignored silently is not verified. Sync creates the `me/` files so imports resolve.
- The library skills have not been tested on real tasks, on any model.

Update this page when you verify any of these.
