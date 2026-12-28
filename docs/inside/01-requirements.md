# 1. Requirements

What Daedalus must do. Each line has a number, so that a test, a bug or a decision can point at it.

**Status:** ✅ built and tested on a Mac. 🟡 built, but part of it is not tested. ⬜ not built.

## The problem

AI tools such as Claude Code can work on your own files, but they are made for developers. They run in a terminal, ask about commands that most people cannot judge, and start each time knowing little about you.

**Daedalus gives people who do not code a small team of AI helpers that works on their own files, on their own computer, and asks before it changes anything.**

## Who it is for

| Person | Needs |
|---|---|
| **A friend who does not code** (the main user) | Start with a double-click, set up in a few minutes, understand every question |
| **A developer** | The same agent system in Claude Code, Codex or OpenCode, without the app. OpenCode has never been run |
| **The maintainer** | Send out a new version without harming anybody's files |

It is **not** for people who want nothing to install, or who have no account with an AI company. An assistant inside the normal ChatGPT, Gemini or Claude app fits them better.

## What it must do

### Start and stop
| # | Requirement | Status |
|---|---|---|
| S0 | Installs on a Mac with one pasted line, with an icon on the Desktop. Never touches a copy that is already there | 🟡 tested by scripts with the real release, not yet by a person |
| S1 | Opens with a double-click. No typing in a terminal | 🟡 scripts tested; a double-click in Finder and Windows are not |
| S2 | Starting twice shows the same program again, not a second one | ✅ |
| S3 | Can put an icon in the Mac's Applications folder | 🟡 tested by scripts, not by a double-click |
| S4 | Quits from the page. When started by a double-click or the icon, it also ends by itself ten minutes after the last page closes, unless a chat is working or waiting | ✅ |
| S5 | Says what is missing, in plain words, if Python or an AI tool is not there | 🟡 |

### Set up a team
| # | Requirement | Status |
|---|---|---|
| T1 | Setup is five short steps with no AI and no commands to approve | ✅ |
| T2 | It suggests agents from what the person wants help with, and they can change the choice | ✅ |
| T3 | Setup never replaces a file that the person has filled in | ✅ |
| T4 | A guide of six pages, which can be skipped and opened again | ✅ |

### Chat
| # | Requirement | Status |
|---|---|---|
| C1 | Works with Claude, ChatGPT and Gemini, through tools that the person has installed and signed in to | 🟡 real chats with all three. Those with ChatGPT and Gemini were run by a script, not by clicks. Gemini CLI was never used with a real model |
| C2 | Several chats at once. Up to six can work at the same time | ✅ |
| C3 | Chats are saved, can be opened again after a restart, and can be deleted. One used with your own ChatGPT or Gemini CLI key can then be read but not carried on | ✅ |
| C4 | Reloading the page loses nothing that was sent, while the app runs | ✅ |
| C5 | The person can stop a reply | ✅ |
| C6 | The person can choose the AI and the model, and use their own key for Claude and ChatGPT | 🟡 no real key was used for a full chat |
| C7 | Photos, PDF, Office and text files can go with a message: six at most, 25 MB each | ✅ PDF words need a Mac |
| C8 | Speech to text, only if the sound stays on the computer | 🟡 not tested with a real voice |

### Ask first
| # | Requirement | Status |
|---|---|---|
| A1 | No file is changed and no command that needs approval is run before the person says yes, unless they already allowed it for this chat or in their AI tool's own settings | ✅ |
| A2 | A card shows the exact command or change that the AI asks for. Its plain words come from the app, not from the AI | ✅ |
| A3 | A request that the app cannot read is never answered with yes | ✅ |
| A4 | "Allow in this chat" is narrow, ends with the chat and is never saved | ✅ |
| A5 | Opening or changing files that usually hold passwords, or files on the person's own list, is refused. A command that names one gets a warning | 🟡 by name and place, not by content. ChatGPT and the older Gemini CLI can still read them |

### See the team
| # | Requirement | Status |
|---|---|---|
| V1 | Each built-in agent is a Greek god with its own look, story, words and power | ✅ |
| V2 | The picture is true: at a desk means working, a hand up means it needs you | ✅ |
| V3 | Only gods who are free chat or show a power | ✅ |
| V4 | No two built-in agents are the same god | ✅ |

### Update
| # | Requirement | Status |
|---|---|---|
| U1 | A copy from a ZIP updates with one button | 🟡 tested by a script with the real 0.2.0 release |
| U2 | An update never changes what the person wrote in `me/`. Only the team list, `roster.md`, is made again | 🟡 the same |
| U3 | `me/` is copied first. No copy, no update | 🟡 the same |
| U4 | A version that does not start is taken back by itself | 🟡 tested with a stand-in release |
| U5 | The person can go back to the version before | 🟡 tested by a script with the real 0.2.0 release |

## Qualities

| # | Requirement |
|---|---|
| Q1 | **Private.** The maker never receives anything. No accounts, no server of ours. GitHub counts downloads without names, and sees your internet address when the app looks for an update |
| Q2 | **Local.** The page can only be opened from the same computer |
| Q3 | **Nothing to install** apart from Python 3.8 or newer and one AI tool. No packages |
| Q4 | **Plain words.** Someone who does not code can understand every sentence |
| Q5 | **No pop-ups.** Questions appear in the page, next to what they are about |
| Q6 | **For everybody.** Works with a keyboard, on a narrow window, in light and dark, and with less motion. Only tested in Chrome |
| Q7 | **Ordinary files.** Everything that the team makes can be opened without Daedalus |

## What it will never do

- Host people's files or chats online.
- Turn approvals off for everything.

## What its agents are told not to do

- Send, publish, pay or delete without asking first.
- Give investment advice or place orders.

These are rules in words, not locks. You can relax them through the Architect, who writes it down.

## Known gaps

- Windows and Linux are not tested. Browsers other than Chrome are not tested.
- No outsider has used it from start to finish yet.
- The Update button has fetched one real release, 0.2.0, started by a script and not by a click.
