# 7. Approvals and safety

The most important promise of Daedalus is that **it asks first**. This page shows how that works, and where it does not.

## The layers

No single wall is trusted. There are six, and each catches what another may miss.

```mermaid
flowchart TB
  A["1. Rules in AGENTS.md<br/>the AI is told to ask"] --> B["2. The tool's own mode<br/>it must ask for changes"]
  B --> C["3. Off-limits check<br/>some files are always refused"]
  C --> D["4. The card<br/>you see the exact request"]
  D --> E["5. You<br/>No, once, or for this chat"]
  E --> F["6. The Reviewer, and a backup<br/>if you have set one up"]
```

Layer 1 is only words, and an AI can ignore words. Layers 2 to 4 are code. There is no automatic backup: ask the Architect for a private one. It leaves out your chats.

## What needs a yes?

| The AI wants to | Claude | ChatGPT | Gemini |
|---|---|---|---|
| Read a file in the Daedalus folder | No card | Reads with commands. Most show a card | No card |
| Change a file | Card | Card | Card |
| Run a command | Card, except simple ones that the tool finds harmless | Card, except simple reading | Card |
| Reach outside the folder | Card | A change shows a card. A simple reading command may run without one | Card |
| Open or change an off-limits file | Refused | A change is refused. Reading goes through commands: see the next row | Refused (Antigravity CLI). The older Gemini CLI has no block on reading |
| Run a command that names an off-limits file | Card with a warning | Card with a warning, if Codex asks. A simple reading command may run without a card | Card with a warning |

The tool decides **whether** to ask. The app decides **what you see**, and can refuse by itself. The app can never turn a "needs a yes" into a silent yes, with one exception: what you allowed for this chat.

**Your own settings count too.** For ChatGPT and Gemini, a command that you always allow in that tool's personal settings runs here without a card, unless you use your own key. For Claude, only the rules in this folder count.

## What is on a card

1. **A title that the app wrote**, such as "Create me/shopping-list.md?".
2. **A note**, such as "Everything now in this file will be replaced".
3. **A warning**, if the file is outside your folder or a command names a private file.
4. **What the AI says**, marked as its own words.
5. **The exact text** of the command or change. Sometimes it starts folded. After 200,000 characters it is cut, and the card says so. With Gemini, two small details are left out: the tool's own summary, and how long it waits.

**Why does the app write the title?** The AI could describe a command wrongly, by mistake or because a web page fooled it. So the plain words come from `plain.py`, which looks at the command itself.

## Commands in plain words: `plain.py`

`mkdir -p me/recipes && cp -n core/library/writer.md me/agents/` becomes:

> **Do these 2 things?**
> 1. Make a folder: me/recipes
> 2. Copy core/library/writer.md into me/agents

Two questions are kept apart:

- **"What are the words for it?"** may be generous. If there are none, the card says: "The app does not know what this does".
- **"Is it harmless enough to fold the exact text away?"** is very strict. Only a short list of exact forms counts, such as `ls me`. Everything else starts open.

So a gap in the words can never hide a command. Hidden characters, which could make text look different from what will run, are shown as codes such as `<U+202E>`.

## "Allow in this chat"

It is narrow on purpose:

- For files it covers `me/` only, never the scripts that Daedalus runs. The button is not offered on a card for a hidden file or for the off-limits list. With Claude, what you allow then covers all of `me/`, and we have not tested if a hidden file still asks.
- For a command, a site or a web search (Claude only) it covers what the button says.
- It ends with the chat, or when you quit. An old chat asks again.

There is no "allow everything" button.

**Do not allow both this and a command that runs a script in `me/`.** Together they let the AI change the script and then run it.

## Off-limits files: `core/hooks/private_files.py`

Two lists:

1. **Fixed:** files that usually hold passwords, such as `.env`, `id_rsa`, `.pem` files and anything in `.ssh`. Also your saved chats and the updater's copy of `me/`.
2. **Yours:** `me/config/off-limits.txt`, one file or folder on each line.

The same code is used in two places: by the app, and as a "hook", a small program that Claude Code runs before it uses its file, search and command tools, and Antigravity before every tool. So it also works in a terminal.

A second hook, `secrets-guard.py`, stops Claude Code from writing common kinds of keys into files. It does not catch every secret, and an ordinary password can get past it.

## Four gates that agents follow

They are written in `AGENTS.md`:

1. **Ask before anything that goes out or cannot be undone:** sending, publishing, paying, deleting.
2. **The Reviewer checks, and can only read.** Nobody marks their own work.
3. **Secrets and private files** are never opened or written down.
4. **Money and trading:** research only.

A fifth check looks for passwords before a private backup is uploaded. Gates 1 to 4 can be relaxed through the Architect, who writes it down in `me/gate-changes.md`. Two parts never can: the Reviewer only reads, and nobody grades their own work. In Claude Code the Reviewer has no tools to write with. With ChatGPT and Gemini, that is a rule in words.

## Where it can fail

Read this part twice.

- **You say yes too fast.** This is the biggest risk. After a yes, the command runs as you and can do what you can do.
- **It goes by name.** A password in `notes.md` is not noticed.
- **A search through a whole folder** can show lines from a key file.
- **Tools that you add yourself** (MCP) are not checked.
- **A script can open files without naming them.** The app cannot see inside a program.
- **An AI can be fooled** by text in a web page or a document ("prompt injection"). The app marks such text as information, but that is not a guarantee. The card is your protection.
- **Your words go to the AI company.** That is how it works. Their rules apply to what they keep.
- **Other programs on your computer** that run as you could read your files, with or without Daedalus.
- **If a hook cannot run**, for example without Python 3, or takes more than ten seconds, the tool carries on without it.

More in [privacy in plain words](../privacy.md).
