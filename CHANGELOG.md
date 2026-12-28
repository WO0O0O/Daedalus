# Changelog

Newest first. Ask the Architect to update (`update-template`). It restores generated files, pulls, and resyncs. Manual fallback: `git checkout -- .claude/agents .claude/skills .agents/skills .codex/agents .opencode/agents`, then `git pull --no-rebase --no-edit upstream main` (if you enabled backup) or `git pull --no-rebase --no-edit origin main` (no backup), then `python3 scripts/sync-adapters.py`. Entries marked "action required" need a step from you.

## Unreleased

- New: `install.sh`, a one-line install for the Mac. It puts an icon on your Desktop and in Applications, without the block that a Mac puts on a ZIP from a browser. A copy that you already have stays as it is.

## 0.2.0 (2026-12-28)

- New: **Daedalus from the inside** (`docs/inside/`), a guide in plain words to every part: requirements, the page, the server, the three AIs, safety, agents, the pixel art and updates.
- New in the app: **updates with one button**, for copies that were downloaded as a ZIP. Your `me/` folder is copied first and nothing that you wrote in it is changed, a version that does not start is taken back by itself, and you can go back later. Looking for updates can be switched off.
- New in the app: open it with a double-click, add it to your Applications folder on a Mac, and quit it from the page. No terminal window has to stay open.
- New in the app: add photos, PDF, Office and text files to a message.
- New in the app: **Your files**, a page with what your team has made and what you added.
- Fixed: the app page could stay blank when it was opened, because the server refused some of its files.
- New in the app: a pixel-art opening scene, and a six-page guide that you can skip or open again.
- Easier to start: welcome pages in the app, a script that builds the whole team at once (`scripts/build-team.py`), commands in plain words on approval cards, and speech to text that stays on your computer.
- New in the app: **Your team**, a view of your agents as Greek gods in pixel art, who work, rest, or put a hand up when they need you. Each has a body, a face, a story and a power of its own: Apollo is the Writer, Hestia looks after home and travel. When they are free they chat with each other. The agents keep their old names in your files, so nothing in `me/` changes.
- New: files that are off limits. Claude Code, Antigravity CLI and the app refuse to open files that usually hold passwords or keys, and anything you list in `me/config/off-limits.txt`. See `docs/privacy.md`.
- New: the Daedalus app, a chat page in your browser that runs on your own computer (`python3 app`). Several chats at once, old chats you can open again, setup, approvals and questions as cards. Works with Claude, ChatGPT (through Codex) and Gemini (through Antigravity CLI), has a model menu, and takes your own key for Claude and ChatGPT. See `app/README.md` for what has been tested.
- `GEMINI.md` points Gemini's tools at `AGENTS.md`.
- **Action required if you update by hand from 0.1.0:** in the restore step, use only `git checkout -- .claude/agents .claude/skills`. The other folders are new, and git stops on a path it does not know.
- **Action required if you have your own skill** called `grill-me`, `decision-1-3-1`, `web-research`, `verification-before-completion` or `humanizer`: rename it, or add `overrides: true`. Sync stops and tells you if this applies.
- New README with artwork in `docs/assets/`.
- 8 new library agents: chief of staff, software engineer, web designer, writer, marketer, money and admin, home and travel, hobbies and wellbeing. There are now 14, all off until chosen.
- 29 new skills. Five Starter skills are on by default. The other 24 are in 6 packs in `core/library/skills/`, off until chosen. Credits are in the new `NOTICE.md`.
- Switch a Starter skill off with `me/config/skills-off.txt`.
- `scripts/sync-adapters.py` now also writes agents and skills for Codex CLI (`.codex/agents/`, `.agents/skills/`) and OpenCode (`.opencode/agents/`). Little tested: see `docs/runtimes.md`. Codex cannot enforce the Reviewer's read-only rule: see `docs/runtimes.md`.
- Adapters made from `me/` are now ignored by git in every adapter folder. Before, the ones in `.claude/` could be committed by mistake.
- Sync now checks for files it must not overwrite before it writes anything, and deletes a file only if it has the GENERATED header line.
- `scripts/check-public.sh` also fails on an adapter generated from `me/`.
- `/initial-setup` recommends agents and packs from your goals, and covers OpenCode.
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
