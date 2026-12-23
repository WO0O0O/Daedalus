# Daedalus

A template for your own agent system. You clone it, open it in an AI coding tool, and type one command. An Architect agent asks about you and your goals, then builds a personal set of agents and skills. A read-only Reviewer agent checks the work.

For people who are new to agents as well as people who write code. You can use it for planning, writing, money, travel and study without touching a line of code.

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

In Codex CLI, type `$initial-setup` instead. In OpenCode, or any other tool, say: "Read AGENTS.md and run the initial setup in core/skills/initial-setup.md."

Clone it, do not fork it. You cannot push to this repository, and the author cannot see what you do here.

## What you get

```mermaid
flowchart LR
  U["You"] --> M["Main session"]
  M -->|"routes by roster"| A["Your agents (me/agents)"]
  M -->|"system changes"| AR["Architect"]
  A -->|"deliverable"| R["Reviewer (read-only)"]
  AR -->|"edits me/, runs sync"| G["files for Claude Code, Codex CLI and OpenCode (generated)"]
```

- **Architect:** builds and changes your system. Ask it for a new agent, a skill, a rule, or an audit.
- **Reviewer:** reads, searches and reports. It cannot edit.
- **13 library agents**, off until you pick them.
- **5 Starter skills**, on from the start, and **24 more in 6 packs**, off until you pick them.
- **8 system skills** that the Architect follows.

You will not be asked to choose from all of this. `/initial-setup` recommends a few from your goals. Anything you turn on is copied into `me/`, so you can change or delete it freely.

### Library agents

| Agent | Use it for |
|---|---|
| Chief of Staff | Planning, promises and deadlines, inbox. A good first agent |
| Money and Admin | Bills, contracts, refunds, complaints (not legal or financial advice) |
| Home and Travel | Meals, trips, household jobs |
| Learning Tutor | Lessons and practice in one subject |
| Career Coach | CVs, applications, interviews |
| Writer | Emails, posts, articles and scripts in your voice |
| Marketer | Who to reach, where, and a plan you can keep up |
| Web Designer | Pages that look good and work on a phone |
| Software Engineer | One bug, feature, script or database change at a time |
| Project Builder | A whole product, from idea to release, in stages |
| Data Science | Analysis, models and experiments |
| Research Analyst | Sourced briefs on any topic |
| Investing Analyst | Company and theme research (research only) |

### Starter skills (on)

| Skill | What it does |
|---|---|
| `grill-me` | Questions your plan before you commit to it |
| `decision-1-3-1` | One problem, three options, one recommendation |
| `web-research` | Answers with links, dates and what could not be confirmed |
| `verification-before-completion` | Checks the work before saying it is done |
| `humanizer` | Makes text sound like a person |

To turn one off, ask the Architect, or add its name to `me/config/skills-off.txt` and run `python3 scripts/sync-adapters.py`.

### Skill packs (off until chosen)

| Pack | Skills |
|---|---|
| Everyday | `inbox-triage`, `weekly-review`, `meeting-action-items`, `file-curation`, `hard-conversation`, `itinerary-planning`, `meal-planning` |
| Money | `contract-review`, `negotiation-case`, `bills-and-subscriptions` |
| Career and learning | `application-tailoring`, `study-plan`, `flashcards` |
| Writing and marketing | `voice-match`, `landing-copy`, `content-calendar` |
| Code | `spec-drafting`, `systematic-debugging`, `test-driven-development`, `review-code-changes`, `exposed-secrets-audit`, `deploy-checklist` |
| Files and data | `pdf-document-extraction`, `data-cleanup-and-analysis` |

The skills draft and check. They do not send, book, buy, cancel or publish. They have not been tested on real tasks yet, and each one says so in its `Evidence` line.

### System skills

| Skill | What it does | Who triggers it |
|---|---|---|
| `initial-setup` | First-run interview that builds your system | You (`/initial-setup`) |
| `add-agent` | Add, change or remove an agent | Architect or you |
| `add-skill` | Add a skill, or turn packs and Starter skills on or off | Architect or you |
| `audit-agent-system` | Audit the system and return a ranked change plan (uses `scripts/inventory-agents.py`, read-only) | Architect or you |
| `log-correction` | Record a mistake and the right behaviour | Architect or you |
| `enable-private-backup` | Back up `me/` to your own private repo | You |
| `change-safety-gate` | Relax or restore a safety gate, with a logged warning | You |
| `update-template` | Pull template updates without touching `me/` | You |

- **Safety gates:** approval before anything outward or irreversible, independent review, a secrets hook, no live trading, a pre-push secrets check.

## Your data

Everything personal lives in `me/`. The files are stored on your computer, and git ignores them. When an agent reads a file, its text goes to the AI provider you use, unless you run a local model. Do not put anything in `me/` that you would not send to that provider. The Architect will recommend a private backup repo on your own GitHub account and set it up if you say yes.

## Updating

Ask the Architect to update (the `update-template` skill). It checks for edits, restores the generated files that sync rewrote for you, pulls from the right remote, resyncs, and verifies. Your `me/` is never changed.

Manual fallback, only if you have not edited template files:

```bash
# 1. put back the generated files that sync changed for you
git checkout -- .claude/agents .claude/skills .agents/skills .codex/agents .opencode/agents
# 2. pull: run ONE of these
git pull --no-rebase --no-edit upstream main   # if you enabled a private backup
git pull --no-rebase --no-edit origin main     # if you did not
# 3. make your own files again
python3 scripts/sync-adapters.py
```

See `CHANGELOG.md` for what changed.

## Docs

| Doc | Read it for |
|---|---|
| `docs/how-it-works.md` | pipeline, ownership, routing, gates |
| `docs/adding-agents-and-skills.md` | growing the system |
| `docs/runtimes.md` | Claude Code, Codex CLI, OpenCode, local models |
| `docs/thesis.md` | why it is built this way |
| `docs/case-studies/` | three real examples |

## Status

Claude Code is the tested runtime. Sync also writes agents and skills in the formats that Codex CLI and OpenCode document, but nobody has run them there yet. One limit is known: in Codex CLI the Reviewer's read-only rule is an instruction, not a lock. See `docs/runtimes.md`.

## Licence

MIT. See `LICENSE`. Many library skills are adapted from other people's MIT-licensed work. Credits and notices are in `NOTICE.md`.
