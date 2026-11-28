# Daedalus

A template for your own agent system. You clone it, open it in an AI coding tool, and type one command. An Architect agent asks about you and your goals, then builds a personal set of agents and skills. A read-only Reviewer agent checks the work.

Built for reasonably technical people who want something useful, not a research project.

## Quick start

Requirements: `git`, `python3` (3.8 or newer), and one of Claude Code, Codex CLI, or OpenCode with a local model.

```bash
git clone https://github.com/WO0O0O/Daedalus.git
cd Daedalus
claude            # or: codex, or: opencode
```

Then type:

```
/initial-setup
```

On a tool without slash skills, say: "Read AGENTS.md and run the initial setup in core/skills/initial-setup.md."

Clone it, do not fork it. You cannot push to this repository, and nothing you do here is visible to the author.

## What you get

```mermaid
flowchart LR
  U["You"] --> M["Main session"]
  M -->|"routes by roster"| A["Your agents (me/agents)"]
  M -->|"system changes"| AR["Architect"]
  A -->|"deliverable"| R["Reviewer (read-only)"]
  AR -->|"edits me/, runs sync"| G[".claude/ (generated)"]
```

- **Architect:** builds and changes your system. Ask it for a new agent, a skill, a rule, or an audit.
- **Reviewer:** reads, searches and reports. It cannot edit.
- **Starter library:** career coach, project builder, research analyst, investing analyst (research only), learning tutor, data science. Off until you pick them.
- **Skills (8, in `core/skills/`):** step-by-step procedures the Architect follows.

| Skill | What it does | Who triggers it |
|---|---|---|
| `initial-setup` | First-run interview that builds your system | You (`/initial-setup`) |
| `add-agent` | Add or change an agent | Architect or you |
| `add-skill` | Add a skill | Architect or you |
| `audit-agent-system` | Audit the system and return a ranked change plan (uses `scripts/inventory-agents.py`, read-only) | Architect or you |
| `log-correction` | Record a mistake and the right behaviour | Architect or you |
| `enable-private-backup` | Back up `me/` to your own private repo | You |
| `change-safety-gate` | Relax or restore a safety gate, with a logged warning | You |
| `update-template` | Pull template updates without touching `me/` | You |

- **Safety gates:** approval before anything outward or irreversible, independent review, a secrets hook, no live trading, a pre-push secrets check.

## Your data

Everything personal lives in `me/`. Git ignores it. It stays on your computer. The Architect will recommend a private backup repo on your own GitHub account and set it up if you say yes.

## Updating

Ask the Architect to update (the `update-template` skill). It checks for edits, restores the generated files that sync rewrote for you, pulls from the right remote, resyncs, and verifies. Your `me/` is never changed.

Manual fallback, only if you have not edited template files:

```bash
git pull upstream main   # after enabling backup (back up me/ first)
git pull                 # no backup enabled
git checkout -- .claude/agents .claude/skills   # run this BEFORE the pull if it complains about local changes
python3 scripts/sync-adapters.py
```

See `CHANGELOG.md` for what changed.

## Docs

| Doc | Read it for |
|---|---|
| `docs/how-it-works.md` | pipeline, ownership, routing, gates |
| `docs/adding-agents-and-skills.md` | growing the system |
| `docs/runtimes.md` | Claude Code, Codex CLI, local models |
| `docs/thesis.md` | why it is built this way |
| `docs/case-studies/` | three real examples |

## Status

Claude Code is the tested runtime. Codex CLI and local models are best-effort: the agent files are plain Markdown, but nothing here has been verified on them yet. See `docs/runtimes.md`.

## Licence

MIT. See `LICENSE`.
