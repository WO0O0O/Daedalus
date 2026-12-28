<p align="center">
<img src="docs/assets/hero.svg" width="100%" alt="Daedalus. Build your own team of AI agents. One Architect asks about you, then builds it. One Reviewer checks the work.">
</p>

<p align="center">
<img src="https://img.shields.io/badge/Claude%20Code-supported-d2623a?style=flat-square" alt="Claude Code: supported">
<img src="https://img.shields.io/badge/Codex%20CLI-experimental-8a5a44?style=flat-square" alt="Codex CLI: experimental">
<img src="https://img.shields.io/badge/OpenCode-experimental-8a5a44?style=flat-square" alt="OpenCode: experimental">
<img src="https://img.shields.io/badge/licence-MIT-1d120d?style=flat-square" alt="licence: MIT">
</p>

<p align="center">
<a href="#start-the-app"><b>Start the app</b></a> ·
<a href="#quick-start-in-a-terminal">In a terminal</a> ·
<a href="#pick-your-agents">Agents</a> ·
<a href="#skills">Skills</a> ·
<a href="#your-data">Your data</a> ·
<a href="#docs">Docs</a>
</p>

A small team of AI helpers that works on your own files, on your own computer. It uses the Claude, ChatGPT or Gemini account you already have. You approve each change in plain words, and everything it makes is an ordinary file that you keep.

Use it as an app in your browser, or inside Claude Code and other coding tools.

<p align="center">
<img src="docs/assets/app/opening.png" width="100%" alt="The app's first page: a pixel-art Greek temple above the sea at sunset, with Daedalus flying past, and a button called Build my team">
</p>

**They ask first.** A change waits for your yes, in plain words.

<img src="docs/assets/app/chat.png" width="100%" alt="A chat that plans three dinners. A card asks: Create me/domains/household/shopping-list.md? The buttons are No, Allow changes in me/ in this chat, and Allow once">

**Your team are Greek gods.** Athena checks the work, Apollo writes, Hestia runs the home. At a desk: working. Hand up: needs you.

<img src="docs/assets/app/team.png" width="100%" alt="Your team as pixel-art Greek gods in a courtyard by the sea. Hestia raises a hand because she needs an answer, Hygieia works at a desk, the others are free">

**Keep what they make.** Ordinary files on your computer.

<img src="docs/assets/app/files.png" width="100%" alt="The page Your files, with the shopping list that the team made open beside the list of files">

You can also add photos, PDFs and Office files to a message, and have several chats at once. Setup in the app takes about three minutes and needs no commands.

<sub>These are real screenshots of the app, with a stand-in AI and a made-up example. <a href="docs/assets/app/make.mjs">This script</a> takes them.</sub>

## Start the app

1. Install one AI tool and sign in: [Claude Code](https://code.claude.com/docs/en/setup), [Codex](https://developers.openai.com/codex/cli) for ChatGPT, or [Antigravity CLI](https://antigravity.google/docs/cli) for Gemini.
2. **On a Mac**, open **Terminal** (press Command and Space, type `Terminal`, press Return), paste this line and press Return:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/WO0O0O/Daedalus/main/install.sh | bash
   ```

   It downloads the newest release into a folder called Daedalus in your home folder, puts an icon on your Desktop and in Applications, and opens Daedalus. It never asks for your password. [Read it first](install.sh) if you like. After this you don't need Terminal again.

If your Mac offers to install developer tools, choose **Install**, wait until it has finished, and paste the line again. If it asks to let Terminal use your Desktop, choose **Allow**: that is for the icon.

<details>
<summary><b>Without Terminal, or on Windows or Linux</b></summary>

Choose **Code**, then **Download ZIP**, and open it. On a Mac, double-click **Start Daedalus.command**. On Windows, **Start Daedalus.bat** (not tested yet). On Linux, run `python3 app`.

A Mac blocks this file the first time, because it came from a browser and has no paid Apple signature. Choose **Done**, open **System Settings**, then **Privacy & Security**, scroll down and choose **Open Anyway**. Then choose **Add app icon** in the sidebar, and Daedalus opens from your Applications folder.

</details>

More in [the app's notes](app/README.md).

## Quick start in a terminal

You need `git`, `python3` (3.8 or newer), and one of Claude Code, Codex CLI or OpenCode (which can run a local model).

```bash
git clone https://github.com/WO0O0O/Daedalus.git
cd Daedalus
claude            # or: codex, or: opencode
```

Then type:

```
/initial-setup
```

> [!NOTE]
> **Codex CLI:** type `$initial-setup` instead.<br>
> **OpenCode or any other tool:** say "Read AGENTS.md and run the initial setup in core/skills/initial-setup.md."

When setup finishes, start a new session so your tool loads the new agents.

**No git?** The ZIP works too, except for the private backup. The app updates it for you.

**What it costs:** Daedalus is free. Claude Code [needs a paid Claude plan](https://code.claude.com/docs/en/setup) or an API key. Codex [works with a free ChatGPT account](https://help.openai.com/en/articles/11369540) and Antigravity CLI [with a free personal Google account](https://antigravity.google/docs/plans/?app=cli), both up to a limit. Checked on 25 December 2026. Their makers can change this.

Clone it, do not fork it. You cannot push to this repository, and the author cannot see what you do here.

## What you get

<table>
<tr>
<td width="50%" valign="middle">

### It asks, then builds

Setup asks a few short questions about you and what you want help with. It shows you your team and builds nothing until you say yes.

</td>
<td width="50%"><img src="docs/assets/setup.svg" width="100%" alt="The setup question about choosing agents: Recommend for me, Start small, or Show me everything"></td>
</tr>
<tr>
<td width="50%" valign="middle">

### A second pair of eyes

The Reviewer reads, searches and lists. It is told never to edit, and no agent grades its own work. Claude Code enforces the read-only rule. OpenCode's lock is untested, and in Codex CLI and other tools it is only an instruction.

</td>
<td width="50%"><img src="docs/assets/review.svg" width="100%" alt="The Reviewer can read, search and list. It cannot edit, write or run"></td>
</tr>
<tr>
<td width="50%" valign="middle">

### You say yes first

Agents are told to ask before they send, publish, spend, delete, deploy or push. Keep your tool's own approval prompts on as well. You can relax most gates later, and every change is logged.

</td>
<td width="50%"><img src="docs/assets/gates.svg" width="100%" alt="Send, publish, spend, delete, deploy and git push all wait for your yes"></td>
</tr>
<tr>
<td width="50%" valign="middle">

### Yours stays separate

Everything personal lives in `me/`, which git ignores. Template updates land everywhere else, so they don't touch your work.

</td>
<td width="50%"><img src="docs/assets/yours.svg" width="100%" alt="core holds the template and gets updates. me holds your profile, agents, skills and files, and git ignores it"></td>
</tr>
</table>

<sub>The pictures in this part are illustrations, not screenshots.</sub>

Also on by default: no live trading, and a secrets check before you push a backup. In Claude Code, a hook blocks common key formats from being written to files. In other tools, install the [git hook](core/hooks/README.md).

## How it works

<img src="docs/assets/how-it-works.svg" width="100%" alt="You ask for something. The main session picks one of your agents. The Reviewer checks the work and it comes back to you. The Architect builds the agents, skills and files in your me folder.">

You talk to the main session. It sends each job to the agent that owns it, and the Reviewer checks finished work before it leaves the system. To change the system itself, ask the Architect. More in [how it works](docs/how-it-works.md). For every part explained in plain words, from the page to the pixel art, read [Daedalus from the inside](docs/inside/README.md).

## Pick your agents

All 14 are off until you choose them. Setup recommends some from what you want help with. Each one you pick is copied into `me/`, so you can change or delete it freely.

<table>
<tr>
<td width="33%" align="center" valign="top"><a href="core/library/chief-of-staff.md"><img src="docs/assets/agents/chief-of-staff.svg" width="64" alt=""></a><br><b>Chief of Staff</b><br><sub>Planning, promises and deadlines, inbox. A good first agent.</sub></td>
<td width="33%" align="center" valign="top"><a href="core/library/money-and-admin.md"><img src="docs/assets/agents/money-and-admin.svg" width="64" alt=""></a><br><b>Money and Admin</b><br><sub>Bills, contracts, refunds, complaints. Not legal or financial advice.</sub></td>
<td width="33%" align="center" valign="top"><a href="core/library/home-and-travel.md"><img src="docs/assets/agents/home-and-travel.svg" width="64" alt=""></a><br><b>Home and Travel</b><br><sub>Meals, trips, household jobs.</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="core/library/learning-tutor.md"><img src="docs/assets/agents/learning-tutor.svg" width="64" alt=""></a><br><b>Learning Tutor</b><br><sub>Lessons and practice in one subject.</sub></td>
<td width="33%" align="center" valign="top"><a href="core/library/career-coach.md"><img src="docs/assets/agents/career-coach.svg" width="64" alt=""></a><br><b>Career Coach</b><br><sub>CVs, applications, interviews.</sub></td>
<td width="33%" align="center" valign="top"><a href="core/library/writer.md"><img src="docs/assets/agents/writer.svg" width="64" alt=""></a><br><b>Writer</b><br><sub>Emails, posts, articles and scripts in your voice.</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="core/library/marketer.md"><img src="docs/assets/agents/marketer.svg" width="64" alt=""></a><br><b>Marketer</b><br><sub>Who to reach, where, and a plan you can keep up.</sub></td>
<td width="33%" align="center" valign="top"><a href="core/library/web-designer.md"><img src="docs/assets/agents/web-designer.svg" width="64" alt=""></a><br><b>Web Designer</b><br><sub>Pages that look good and work on a phone.</sub></td>
<td width="33%" align="center" valign="top"><a href="core/library/software-engineer.md"><img src="docs/assets/agents/software-engineer.svg" width="64" alt=""></a><br><b>Software Engineer</b><br><sub>One bug, feature, script or database change at a time.</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="core/library/project-builder.md"><img src="docs/assets/agents/project-builder.svg" width="64" alt=""></a><br><b>Project Builder</b><br><sub>A whole product, from idea to release, in stages.</sub></td>
<td width="33%" align="center" valign="top"><a href="core/library/data-science.md"><img src="docs/assets/agents/data-science.svg" width="64" alt=""></a><br><b>Data Science</b><br><sub>Analysis, models and experiments.</sub></td>
<td width="33%" align="center" valign="top"><a href="core/library/research-analyst.md"><img src="docs/assets/agents/research-analyst.svg" width="64" alt=""></a><br><b>Research Analyst</b><br><sub>Sourced briefs on any topic.</sub></td>
</tr>
<tr>
<td width="33%" align="center" valign="top"><a href="core/library/investing-analyst.md"><img src="docs/assets/agents/investing-analyst.svg" width="64" alt=""></a><br><b>Investing Analyst</b><br><sub>Company and theme research. Research only.</sub></td>
<td width="33%" align="center" valign="top"><a href="core/library/hobbies-and-wellbeing.md"><img src="docs/assets/agents/hobbies-and-wellbeing.svg" width="64" alt=""></a><br><b>Hobbies and Wellbeing</b><br><sub>Gardening, yoga, crafts and other free time. Not medical advice.</sub></td>
<td width="33%" align="center" valign="top"><img src="docs/assets/agents/your-own.svg" width="64" alt=""><br><b>Your own</b><br><sub>Not on the list? Tell the Architect what job you want done and it builds the agent.</sub></td>
</tr>
</table>

## Skills

A skill is a set of steps an agent follows. They draft and check. They ask before they send, publish, deploy or spend. They have not been tested on real tasks yet, and each one says so in its `Evidence` line.

**On from the start**

| Skill | What it does |
|---|---|
| `grill-me` | Questions your plan before you commit to it |
| `decision-1-3-1` | One problem, three options, one recommendation |
| `web-research` | Answers with links, dates and what could not be confirmed |
| `verification-before-completion` | Checks the work before saying it is done |
| `humanizer` | Makes text sound like a person |

To turn one off, ask the Architect, or add its name to `me/config/skills-off.txt` and run `python3 scripts/sync-adapters.py`.

**Six packs, off until you choose them**

| Pack | Skills |
|---|---|
| Everyday | `inbox-triage`, `weekly-review`, `meeting-action-items`, `file-curation`, `hard-conversation`, `itinerary-planning`, `meal-planning` |
| Money | `contract-review`, `negotiation-case`, `bills-and-subscriptions` |
| Career and learning | `application-tailoring`, `study-plan`, `flashcards` |
| Writing and marketing | `voice-match`, `landing-copy`, `content-calendar` |
| Code | `spec-drafting`, `systematic-debugging`, `test-driven-development`, `review-code-changes`, `exposed-secrets-audit`, `deploy-checklist` |
| Files and data | `pdf-document-extraction`, `data-cleanup-and-analysis` |

<details>
<summary><b>System skills</b>: the 8 procedures the Architect follows</summary>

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

</details>

## Your data

Everything personal lives in `me/`. The files are stored on your computer, and git ignores them.

> [!IMPORTANT]
> When an agent reads a file, its text goes to the AI provider you use, unless you run a local model. Do not put anything in `me/` that you would not send to that provider.

Some files are off limits to agents, and you can add your own. [Privacy in plain words](docs/privacy.md) says what stays, what leaves and what is blocked.

The Architect will recommend a private backup repo on your own GitHub account and set it up if you say yes.

## Updating

**In the app:** when a new version is out, **Update ready** shows in the sidebar. Press it to see what is new, then **Update**. The app copies your `me/` folder first, tries the new version on the side, swaps the files and starts again. If the new version does not start, the old one comes back by itself. You can also go back later: press the version number.

This is for copies that you downloaded as a ZIP. A ZIP from before version 0.2.0 has no update button: download it again, quit the old one, and move your `me` folder into the new one.

**With git:** ask the Architect to update (the `update-template` skill). It checks for edits, restores the generated files that sync rewrote for you, pulls from the right remote, resyncs, and verifies. Your `me/` is never changed.

<details>
<summary><b>Update by hand</b>, only if you have not edited template files</summary>

```bash
# 1. put back the generated files that sync changed for you
#    (updating from 0.1.0? use only .claude/agents .claude/skills here)
git checkout -- .claude/agents .claude/skills .agents/skills .codex/agents .opencode/agents
# 2. pull: run ONE of these
git pull --no-rebase --no-edit upstream main   # if you enabled a private backup
git pull --no-rebase --no-edit origin main     # if you did not
# 3. make your own files again
python3 scripts/sync-adapters.py
```

</details>

See the [changelog](CHANGELOG.md) for what changed.

## Docs

| Doc | Read it for |
|---|---|
| [Privacy](docs/privacy.md) | what stays on your computer, what leaves it, what is off limits |
| [How it works](docs/how-it-works.md) | pipeline, ownership, routing, gates |
| [Adding agents and skills](docs/adding-agents-and-skills.md) | growing the system |
| [Runtimes](docs/runtimes.md) | Claude Code, Codex CLI, OpenCode, local models |
| [Thesis](docs/thesis.md) | why it is built this way |
| [Case studies](docs/case-studies) | three real examples |

## Status

Claude Code is the tested runtime. Sync also writes agents and skills in the formats that Codex CLI and OpenCode document, but they are little tested there: the setup has been run once in Codex, and never in OpenCode. A full `/initial-setup` run on a fresh clone has been recorded in the browser app, with Claude, but not in a terminal. The Reviewer's read-only rule is enforced in Claude Code, untested in OpenCode, and only an instruction in Codex CLI and other tools. See [runtimes](docs/runtimes.md).

## Licence

MIT. See [LICENSE](LICENSE). Many library agents and skills are adapted from other people's MIT-licensed work. Credits and notices are in [NOTICE.md](NOTICE.md).
