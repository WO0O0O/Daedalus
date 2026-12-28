# 8. The agent system

## What is an agent, really?

**An agent is a text file.** It tells the AI who to be: the job, what to read first, how to work, when to ask, and which tools it may use. There is no separate brain for each one. Zeus and Hestia are the same model with different instructions.

So why not one big instruction? Because short, clear instructions work better than long, mixed ones, and because each agent can have its own folder, tools and limits.

A **skill** is a procedure: a text file with steps for one kind of task, such as planning meals. An agent is *who*, a skill is *how*.

## An agent file

```markdown
---
name: writer
description: Helps with emails, letters and speeches…
tools: read, search, list, write
model: standard
---

# Writer
You help the user write…
```

- **`description`** is how the AI decides who gets a task. It is the most important line.
- **`tools`** is a limit. The Reviewer has no `write`, so in Claude Code it cannot change what it judges.
- **`model`** is a size: `light`, `standard` or `heavy`. `me/config/models.conf` says which real model that is. For Claude it starts as Haiku, Sonnet and Sonnet.

## Who is there

**Always on, in `core/agents/`:**

| Agent | God | Job |
|---|---|---|
| Architect | Daedalus | Builds and changes the system itself |
| Reviewer | Athena | Checks finished work. Is only meant to read: Claude Code enforces it, the others are told so |

The **Guide**, Hermes, has no agent file. It is the AI that you talk to, before it passes a job on.

**To choose from, in `core/library/`:**

| Agent | God | Job |
|---|---|---|
| Chief of staff | Zeus | Your week, and what you promised |
| Home and travel | Hestia | Meals, trips, jobs around the house |
| Hobbies and wellbeing | Hygieia | Garden, yoga, crafts |
| Money and admin | Hades | Bills, letters, forms |
| Learning tutor | Mnemosyne | Teaches a little at a time |
| Writer | Apollo | Emails, letters, speeches |
| Career coach | Nike | CVs, applications, interviews |
| Marketer | Aphrodite | Helps a business get noticed |
| Web designer | Iris | Web pages |
| Software engineer | Hephaestus | Code |
| Project builder | Prometheus | A bigger product, from idea to finished |
| Data science | Urania | Spreadsheets and numbers |
| Research analyst | Artemis | Looks things up, with sources |
| Investing analyst | Poseidon | Explains companies and risks. Never trades |

**Skills:** 13 in `core/skills/` and 24 in `core/library/skills/`. Five of the 13 are Starter skills, on for everybody: `grill-me`, `decision-1-3-1`, `web-research`, `verification-before-completion` and `humanizer`. The other eight look after the system, such as `add-agent`. The 24 arrive with the agents that use them.

## How a task finds its agent

```mermaid
flowchart LR
  Y["You"] --> G["Guide<br/>reads the roster"]
  G -->|"→ writer: a letter"| A["Writer"]
  A --> R{"Will it leave<br/>your computer?"}
  R -->|yes| V["Reviewer"]
  R -->|no| Y2["You"]
  V --> Y2
```

1. `AGENTS.md` tells every AI to read `me/roster.md`, a short list of who does what.
2. It picks one, and writes a line such as `→ writer: a letter to the bank`.
3. The agent reads your profile and its own folder in `me/domains/`.
4. If the work will be sent or published, the Reviewer looks at it in a separate turn.

The line with the arrow has two uses. You can see who works, and the app reads it to move the right god to a desk.

## The four steps of a piece of work

**Plan** (what, limits, what needs a yes) → **Build** (one change at a time) → **Review** (by somebody else) → **Sync** (write down what changed).

## Memory

An AI starts each chat knowing nothing. So what must last is written in files:

| File | Holds |
|---|---|
| `me/profile.md` | Who you are and how you like answers |
| `me/roster.md` | Your team. A script makes it |
| `me/domains/<folder>/overview.md` | What an agent has learned about that part of your life |
| `me/corrections.md` | Mistakes that must not happen again |
| `me/AGENTS.md` | Your own rules |

You can read all of them, and change all but the roster, which is made again. The AI tool also keeps its own memory of each chat, by its own rules.

## Sync: one source, many tools

Claude Code, Codex and OpenCode each want agents in another folder and format. `scripts/sync-adapters.py` reads `core/` and `me/`, and writes the right files for each.

```mermaid
flowchart LR
  C["core/"] --> S["sync-adapters.py"]
  M["me/"] --> S
  S --> A[".claude/"] & B[".agents/"] & D[".codex/"] & E[".opencode/"] & F["me/roster.md"]
```

Every agent and skill file that it makes holds a line that says GENERATED. Never edit those: the next sync writes over them. The script never writes over a file there without that line. The one exception is `me/roster.md`, which it always makes again. If one of yours has the same name as one of ours, it stops and tells you, and only `overrides: true` in your file means "I want mine".

## Adding your own

Ask the Architect: "I need somebody for my choir." It asks a few questions, writes `me/agents/choir-manager.md`, makes a folder and runs sync. In the team view your agent keeps its own name, and looks like Heracles, Medusa, the Oracle, Ariadne or the Minotaur until you choose another.

More: [adding agents and skills](../adding-agents-and-skills.md), [which tool enforces what](../runtimes.md), and [the ideas behind it](../thesis.md).
