---
name: initial-setup
description: First-run interview that builds the user's personal agent system in me/. Use when the user types /initial-setup, or when me/AGENTS.md is missing or says setup is not done.
manual: true
---

# Initial setup

Goal: a working personal team in `me/` after four short steps. Run this in the main session. A script builds the files, so do not write them one by one.

In the browser app, the app does this itself. If the user is there and has no team yet, tell them to choose **Set up my team**.

## Rules

- Many users have never used an agent or a terminal. Use plain words. Never say "round", "domain", "pack", "sync", "gate" or "frontmatter" to them.
- Number the steps "Step 1 of 4" and so on, in order, and do not skip a number.
- In Claude Code, use the `AskUserQuestion` tool. In other tools, ask in chat and accept a number or free text.
- Say first: the files stay on this computer, in the `me/` folder. What they type, and the files an agent reads, go to the AI company they use, unless they run a local model.
- Never ask for passwords, keys, a surname, an email or an address. If they offer a password or key, refuse and explain.
- Never ask about something they have not seen yet, such as "is anyone missing from the list?" before they have the list.
- Do not run git. It may not be installed, and setup does not need it.

## Before you start

If `me/AGENTS.md` says `setup: done`, ask if they want a small change (go to the Architect) or to start again. Never replace `me/` without a yes.

## Steps

1. **You.** What to call them. What fits them best: working, retired, student, at home, looking for work, own business, or something else.
2. **What they want help with.** Run nothing. Offer these in groups, and say that they can choose many or say it in their own words: cooking and meals (`food`), garden, yoga and hobbies (`hobby`), home and family (`home`), trips and days out (`travel`), getting organised (`organise`), bills and paperwork (`money`), writing (`write`), learning something (`learn`), finding a job (`job`), a business or club (`business`), websites and apps (`web`), looking things up (`facts`).
3. **In their own words.** Ask them to tell you about themselves as they would tell a friend. Give examples: a normal week, what takes too much time, what they enjoy, an allergy or a bad knee, how they like to be spoken to. Ask if they want short or detailed answers. Then: "Is there anything private in this folder that your team should never open? If you are not sure, say no."
4. **Their team.** Show the people that fit, one plain line each, from `PEOPLE` in `scripts/build-team.py`. Say that three to five is a good start, that the full list has 14, and that they can change it later. Offer to show everyone. Ask for a yes.

## Build (after the yes)

1. Write the answers to `me/config/setup.json` with your file tool, not with a shell command:
   `{"name": "", "situation": "", "help": [], "words": "", "replies": "short", "agents": [], "off_limits": []}`
   `words` holds what they said, as they said it. `agents` holds file names from `core/library/` without `.md`.
2. Run `python3 scripts/build-team.py me/config/setup.json`. It makes every file, runs sync and checks it. It never replaces a file that is there.
3. If it prints a problem, fix the answer it names and run it again. Do not build by hand.
4. Claude Code with a Max plan only: ask if the Architect may use Opus. If yes, add `architect=opus` to `me/config/models.conf` and run `python3 scripts/sync-adapters.py`.

## Tell them

In under eight short lines, with no file names or command output: who is on the team, that they can just ask, one example to try for each of the first three people, and that they can say "change my team" at any time. In Claude Code, Codex or OpenCode in a terminal, add that they should start a new session first.

Then offer one thing: "Shall I ask you a few questions, so your team knows you better?" If yes, ask up to five, one at a time, and save the answers in the right `overview.md` files with their agreement.

Mention an online backup only if they ask, or have used GitHub. The skill is `enable-private-backup`.

## For someone who wants more control

`docs/adding-agents-and-skills.md` and the full lists in `core/library/` and `core/library/skills/`. The Architect can add, change or remove anything later.

## Done when

- The script printed `build-team: done`
- The user has seen their team and said yes before the build
- No secret was written anywhere
