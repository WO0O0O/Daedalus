# Daedalus from the inside

This guide explains every part of Daedalus: what it must do, how it is built, and why. You do not need to be a programmer. Words that may be new are in the [glossary](12-glossary.md).

It describes version 0.2.0. When the code and this guide disagree, the code is right and the guide needs a fix.

## Read in this order

| # | Page | The question it answers |
|---|---|---|
| 1 | [Requirements](01-requirements.md) | What must it do, for whom, and what will it never do? |
| 2 | [The big picture](02-big-picture.md) | What are the parts, and how do they fit together? |
| 3 | [From start to stop](03-stages.md) | What happens at each stage, and what happens to one message? |
| 4 | [The page](04-frontend.md) | How does the part that you see work? |
| 5 | [The server](05-backend.md) | How does the program behind the page work? |
| 6 | [The three AIs](06-ai-tools.md) | How does it talk to Claude, ChatGPT and Gemini? |
| 7 | [Approvals and safety](07-approvals-and-safety.md) | How does "ask first" work, and where can it fail? |
| 8 | [The agent system](08-agent-system.md) | What is an agent here, and how is a team made? |
| 9 | [The gods and the pixel art](09-gods-and-art.md) | How are the pictures drawn, and what do they mean? |
| 10 | [Updates and releases](10-updates.md) | How does the Update button keep files safe? |
| 11 | [Tests, limits and decisions](11-tests-and-decisions.md) | How do we know that it works, and why is it built this way? |
| 12 | [Glossary](12-glossary.md) | What does that word mean? |

**Only ten minutes?** Read page 2, then "One message, step by step" on page 3.

## I want to change something. Where do I look?

| To change | Open |
|---|---|
| Words, buttons or behaviour in the chat | `app/static/app.js` |
| Colours, spacing, light and dark | `app/static/app.css` |
| The setup questions | `app/static/welcome.js`, and `HELP` in `scripts/build-team.py` |
| The six guide pages | `app/static/guide.js` |
| What a god says, or their story | `app/static/gods.js` |
| How a god looks | `app/static/figures.js` |
| A god's power | `app/static/powers.js` |
| Which god does which job | `USUAL` in `app/static/world.js` |
| What an agent knows and does | `core/library/<name>.md` for everybody, `me/agents/<name>.md` for you |
| The rules that every AI reads | `AGENTS.md` |
| Which files are off limits | `core/hooks/private_files.py` |
| What an approval card says | `app/plain.py` for commands, `app/describe.py` for the rest |

**After a change**

- To an agent or skill: run `python3 scripts/sync-adapters.py`, or the AI tools do not see it. A change in `core/library/` only reaches teams that are built later: a team that exists has its own copy in `me/agents/`.
- To anything outside `me/`: run `python3 scripts/list-files.py`, then the tests on page 11. The list needs git, so it does not work in a copy from a ZIP.
- In a copy from a ZIP, the next update replaces what you changed in `app/` or `core/`. Your version is kept in `.update/changed/`.
