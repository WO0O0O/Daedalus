---
name: initial-setup
description: First-run interview that builds the user's personal agent system in me/. Use when the user types /initial-setup, or when me/AGENTS.md is missing or says setup is not done.
manual: true
---

# Initial setup

Goal: interview the user, then build a working personal agent system in `me/`. Run this in the main session. The main session owns the question tool. Hand file work to the `architect` agent once the plan is approved, or do it as the Architect if the session is pinned to it.

## Rules

- Ask one round at a time. Keep each question short.
- In Claude Code, use the `AskUserQuestion` tool (up to 4 questions in a call, 2 to 4 options each; the user can always type their own answer). On other runtimes, ask numbered questions in chat and accept a number or free text.
- Tell the user first, before round 1: the files are stored on this computer, in `me/`, which git ignores. When an agent reads a file, its text goes to the AI provider they use, unless they run a local model. The answers in this chat go there too.
- Never ask for passwords, keys or tokens. If the user offers one, refuse and explain.
- Ask for a first name or nickname only. No surname, email or address is needed.
- Do not build anything until the user approves the plan in round 8.

## Step 0: state check

1. Create the folders up front: `mkdir -p me/config me/domains me/agents me/skills`. Then run `python3 scripts/sync-adapters.py`. It creates `me/AGENTS.md` and the other `me/` files if missing.
2. If `me/AGENTS.md` says `setup: done`, ask whether to change something small (route to the Architect procedures) or redo setup. Never overwrite `me/` without a yes.

## Rounds

1. **You.** What to call you. Your situation in a line (student, employed, freelance, other). Comfort with a terminal: low, medium, high.
2. **Goals.** Up to three things you want help with in the next three months. Free text.
3. **Agents and skill packs.** Explain in two lines: an agent is a helper with a job, a skill is a set of steps it follows. Everything can be removed later. Then ask how they want to choose:
   - **Recommend for me** (default): pick one to three agents and one or two packs from the goals. Use the tables below. Say why, in one line each.
   - **Start small:** Chief of Staff and the Everyday pack.
   - **Show me everything:** ask the tables below as multi-select questions. Agents: one call, four questions. Packs: one call, two questions of three. Tell them to type "none" to skip a question.
   Also ask if they need a helper that is not listed (free text). Warn at five or more agents or three or more packs: more choices make routing worse and use more context, most of all on small local models.
4. **Runtime and plan.** Which tool are you using (Claude Code, Codex CLI, OpenCode, another or a local model)? If Claude Code: which plan (Pro, Max, API key, not sure)? Map to tiers:
   - Pro, API key or not sure: `standard=sonnet`, `light=haiku`, `heavy=sonnet`.
   - Max: same, and ask whether the Architect may use `opus` (`architect=opus`). Default no.
   - API key: also say that each use is billed, so fewer agents and packs cost less.
   - Codex, OpenCode or local: do not write model placeholders. Tell the user, in plain words, from `docs/runtimes.md`: (a) the tool's own settings choose the model; (b) sync writes their agents and skills for Codex CLI and OpenCode, and they start a new session to see them; on any other tool they say "act as the <name> in me/agents/<name>.md"; (c) keep the tool's approval mode and sandbox on, and install the git hook from `core/hooks/README.md`; (d) in Codex the Reviewer's read-only rule is not enforced, so review in a read-only session; (e) for a small local model, start with one or two agents and no extra packs, and check output more. Skip `me/config/models.conf` unless they also use Claude Code.
5. **Files.** What do you already have that agents should know (CV, notes, project folders, data, spreadsheets)? Where should they live? Default: `me/domains/<domain>/inbox/`. Say again that text an agent reads goes to their AI provider, unless the model is local. Warn: no secrets, no files you could not show a friend. Then ask: is anything off limits? Write each file or folder they name to `me/config/off-limits.txt`, one a line. Say that this is a strong reminder and not a lock: the safest place for a private file is outside this folder.
6. **Working style.** Replies: short or detailed. Approval: default safe gates (recommended) or tell me what annoys you (the Architect can adjust gates later with a logged warning).
7. **Backup.** Recommend a private repository on the user's own GitHub account, because `me/` is only on this computer. Ask yes or no. If yes, run the `enable-private-backup` skill after the build. If no, say they can ask any time.
8. **Plan.** Show: the agents and skill packs to turn on, the five Starter skills that are already on (ask if any should be off), the files to create, the model tiers, the gates in force, and the backup choice. Ask for approval.

## What to offer

| Question | Agents |
|---|---|
| Everyday life | Chief of Staff, Money and Admin, Home and Travel, Learning Tutor |
| Words and growth | Writer, Marketer, Web Designer, Career Coach |
| Building and facts | Software Engineer, Project Builder, Data Science, Research Analyst |
| Anything else? | Investing Analyst (research only), No more |

| Pack | Good for | Goes with |
|---|---|---|
| `everyday` | inbox, weekly review, meetings, files, hard messages, trips, meals | Chief of Staff, Home and Travel |
| `money` | contracts, negotiating, bills | Money and Admin |
| `career-learning` | job applications, study plans, flashcards | Career Coach, Learning Tutor |
| `writing-marketing` | writing in your voice, page copy, content plan | Writer, Marketer, Web Designer |
| `code` | specs, debugging, tests, review, leaked keys, deploys | Software Engineer, Project Builder |
| `files-data` | PDFs and scans, messy spreadsheets | Data Science, Research Analyst, Money and Admin |

A user can also pick single skills from a pack (`core/library/skills/`).

## Build (after approval)

1. Write `me/profile.md` from `core/templates/profile.md` using the answers.
2. Claude Code only: write `me/config/models.conf` from the tiers (start from `core/templates/models.conf`). Other users skip this step.
3. Copy each chosen library agent from `core/library/` to `me/agents/`, then customise it with the user's goals, files and tone. Remove the `library: true` line. Use the `add-agent` skill steps.
   Copy each chosen skill as it is: `cp -n core/library/skills/<name>.md me/skills/`. If the user wants a Starter skill off, follow `add-skill`.
4. Create `me/domains/<domain>/overview.md` for each domain, from `core/templates/domain-overview.md`, and list the files the user named.
5. Create `me/corrections.md` and `me/gate-changes.md` from `core/templates`.
6. Edit `me/AGENTS.md`: set `setup: done`, keep the three include lines.
7. Run `python3 scripts/sync-adapters.py`, then `python3 scripts/sync-adapters.py --check`. Show both outputs.
8. Offer a Reviewer pass over `me/` (separate turn). Offer it, do not skip the offer.

## Hand-over message

Say, in under 12 lines: what was built, where it lives, how to talk to an agent (just ask and watch the `→ agent: task` line, or pin it with `/agent-name`, `$agent-name` in Codex CLI), how to add or remove agents and skills ("tell the Architect"), to start a new session so the tool sees them, how to update ("ask the Architect to update"), and one suggested first prompt per agent.

## Done when

- `me/AGENTS.md` says `setup: done`
- Sync and `--check` both exit 0, output shown
- The user has seen the plan and said yes
- No secret was written anywhere
