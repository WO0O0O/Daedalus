# 2. The big picture

## In one paragraph

Daedalus is a small program on your computer. It shows a web page that only you can open. When you type a message, the program passes it to an AI tool that you installed yourself, such as Claude Code. That tool sends it to its maker, gets the answer, and asks for permission when it wants to change a file. Daedalus turns all of that into a calm page with plain words and buttons.

**Daedalus is not an AI.** It is the desk, the rules and the filing cabinet around one.

## The parts

```mermaid
flowchart LR
  subgraph PC["Your computer"]
    P["The page<br/>(your browser)"]
    S["The server<br/>(Python program)"]
    T["The AI tool<br/>(Claude Code, Codex or Antigravity)"]
    F["Your files<br/>(the me folder)"]
  end
  C["The AI company<br/>(Anthropic, OpenAI or Google)"]
  G["GitHub<br/>(new versions only)"]
  P <-->|"messages, cards"| S
  S <-->|"JSON, line by line"| T
  T <-->|"reads and changes"| F
  S -->|"saves chats"| F
  T <-->|"your words, files it reads"| C
  S -.->|"is there an update?"| G
```

| Part | Job | Made of |
|---|---|---|
| **The page** | Shows chats, cards, the team and files | JavaScript, CSS and one HTML file in `app/static/` |
| **The server** | Joins everything together, checks every request, saves chats | Python in `app/` |
| **The AI tool** | Does the thinking and the work on files | Not ours. You install it |
| **The agent system** | Tells the AI who is on your team and what the rules are | Markdown text in `core/` and `me/` |

## Two products in one folder

1. **The agent system** is a set of text files: rules, agents and skills. Any AI tool that reads such files can use it, without our app.
2. **The app** is a friendly way to use it.

The app could disappear, and your team would still work in Claude Code. That is on purpose.

## The folders

```
Daedalus/
├── install.sh               the one-line install for a Mac
├── Start Daedalus.command   double-click on a Mac
├── Start Daedalus.bat       double-click on Windows
├── VERSION                  the number of this version
├── AGENTS.md  CLAUDE.md     the rules that every AI reads first
├── app/                     THE APP
│   ├── *.py                 the server
│   ├── static/              the page
│   └── tests/
├── core/                    THE AGENT SYSTEM, the same for everybody
│   ├── agents/              Architect and Reviewer
│   ├── library/             14 agents to choose from, and their skills
│   ├── skills/              step-by-step procedures
│   ├── templates/           empty forms for your files
│   ├── hooks/               safety checks
│   └── files.txt            the list of the app's own files
├── scripts/                 build a team, sync, checks
├── docs/
├── me/                      YOURS. See "who owns what" below
│   ├── profile.md           who you are
│   ├── agents/  skills/     your team
│   ├── domains/             a folder for each part of your life
│   ├── files/               photos and documents that you added
│   ├── chats/               your saved chats
│   └── config/              your choices, and your off-limits list
├── .claude/ .agents/ .codex/ .opencode/     made by a script, one for each AI tool
└── .update/                 used by the updater. Hidden
```

## The most important rule: who owns what

| Owner | Where | Who may change it |
|---|---|---|
| **The template** | `app/`, `core/`, `scripts/`, `docs/`, the files at the top such as `AGENTS.md`, and the settings of the hooks | A new version |
| **You** | `me/` | You, and your team after you say yes |
| **A script** | The agents and skills in `.claude/`, `.agents/`, `.codex/`, `.opencode/`, and `me/roster.md` | `scripts/sync-adapters.py` makes them again from the other two |

Everything else follows from this. An update replaces the first row, makes the third again, and leaves what you wrote alone. A private backup only needs the second.

**Where does `me/` go?** We never receive it. The AI company gets the files that your team reads. It goes to your own GitHub only if you ask for a private backup, and then without your chats.

## What is unusual about it

- **No framework and no packages.** The server uses only what comes with Python. The page uses only what comes with the browser. There are no extra packages to install or keep up to date.
- **No picture files in the app,** except one small icon for the browser tab. Every god and temple is drawn by code. The only pictures in the project are for its documents.
- **It borrows your AI.** It has no AI account of its own, so there is nothing for you to pay us, and nothing of yours for us to keep.
