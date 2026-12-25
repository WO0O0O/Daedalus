# Daedalus app

A chat page in your browser, for people who would rather not work in a terminal or a code editor. It runs on your computer and uses the Claude Code you already have.

## Start it

You need Python 3.8 or newer, and Claude Code installed and signed in.

```bash
python3 app
```

Run it in the Daedalus folder. Your browser opens by itself. Keep the terminal window open, and press Ctrl+C there to stop.

New here? Choose **Set up my team**. It asks a few questions and builds nothing until you approve the plan.

## What it does

- One chat at a time. **New chat** ends the current one.
- Questions and approvals appear as cards. Nothing on a card happens until you choose.
- Some cards also offer to allow the same thing for the rest of the chat. That ends with the chat and is never saved. For files it only covers your own folder, `me/`. Think before allowing both that and a command that runs a script kept in `me/`: together they let Claude change the script and run it.
- **Stop** ends a reply. Reloading the page loses nothing while the app is running.
- Light, dark or the same as your computer.

Not here yet: old chats, several chats at once, adding files, and pages for your team and files.

## Your data and safety

- The page is only served to this computer. The link holds a private key that changes at every start. Anyone with the link who is using this computer could use Claude Code as you, so do not share it.
- The app sends nothing anywhere itself. Claude Code sends your messages, and the files it reads, to your AI provider.
- It never sees your password or sign-in. If you are signed out, it tells you to run `claude` in a terminal.
- Claude Code's normal rules decide what needs your approval. Some things do not, such as reading files in this folder. The app never turns approvals off.
- **Your personal Claude Code settings (`~/.claude/settings.json`) are not used here.** That leaves out your allow rules, and also any deny rules and safety hooks you added there. Put the ones you rely on in `.claude/settings.local.json` in this folder. Rules and hooks in this folder still count.
- For commands, the card shows the exact text that will run. Known hidden characters are made visible.

## For developers

| File | Job |
|---|---|
| `claude.py` | Talks to `claude`. The only file that knows its message format |
| `server.py` | The local web server and its checks |
| `static/` | The page. No outside code, fonts or pictures |
| `tests/` | `python3 app/tests/test_app.py`, and `node app/tests/page.mjs` for the page in Chrome. They use a stand-in, so they cost nothing |

Tested on a Mac with Claude Code 2.1.352, Python 3.9 and 3.14, and Chrome. Not tested on Windows or Linux, or in other browsers. It uses `--permission-prompt-tool stdio`, which the public command reference does not describe, so a Claude Code update could break approvals. The app is designed to refuse anything it cannot read.

Daedalus is an independent project. It runs Claude Code, and is not made or endorsed by Anthropic.
