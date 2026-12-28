# Privacy in plain words

## What stays on your computer

- Everything personal is in one folder, `me/`: your profile, agents, notes and files. Git ignores it, so it is not uploaded with the rest.
- The maker of Daedalus cannot see your files or your chats. Nothing is sent to them. GitHub counts downloads, without names. They only see you if you star or fork the project, or open an issue.
- The browser app saves your chats in `me/chats/`. They never go into a private backup, and agents may not open them. Deleting a chat removes it there. The AI tool (Claude Code, Codex or Antigravity) keeps its own copy, by its own rules.
- The app's microphone button turns sound into text on this computer. The app only shows it when the browser says that it can do that without the internet. Your computer's own dictation is different: Windows voice typing sends the sound to Microsoft, and a Mac sends it to Apple unless its Keyboard settings say that it stays on the device.
- **Updates never change your things.** The app's updater cannot write to `me/`. After it, the script that lists your agents runs, as it does after any change to them: it makes `me/roster.md` again, and adds an empty `AGENTS.md`, `profile.md`, `gate-changes.md` or `corrections.md` only if you have none. Before an update it copies `me/` to a hidden folder, `.update/copy/`, on your computer. Agents may not open that copy. It is removed the first time you start Daedalus after 14 days, or at the next update. A chat that you delete is deleted there too, but a file that you delete yourself stays in the copy until then. If you had changed one of the app's own files, your version is kept in `.update/changed/`. Files in the AI tools' folders that start with a GENERATED line are not kept: they are made again from your agents.

- When you add a Word, Excel, PowerPoint or PDF file to a chat, the app keeps its words as plain text in a hidden folder, `me/files/.text/`, so that the AI can read them. The copy is removed the next time you open Your files or send a file, once the document is gone or on your off-limits list.

## What leaves it

- **What you type, every file you add to a chat, and every file an agent reads,** goes to the company behind the AI you chose: Anthropic, OpenAI or Google. What they keep, and whether they train on it, depends on your account with them. Check its privacy settings. A local model sends nothing.
- **A web search or web page** that an agent opens is seen by that site.
- **Looking for updates.** Once a day, when you open the app, it asks GitHub for the newest version. GitHub sees your internet address, as every website does, and nothing about you or your files. Press the version number in the sidebar to switch this off. A copy that you made with git never asks.
- **A private backup,** only if you say yes to one. It goes to your own GitHub account.

## What agents may touch

This is how the browser app works with Claude, and with Gemini through Antigravity CLI.

| Place | Read | Change |
|---|---|---|
| Your `me/` folder | Yes | Asks. You can allow it for the rest of a chat |
| The rest of the Daedalus folder | Yes | Asks |
| Anywhere else on your computer | Asks | Asks |
| Files that usually hold passwords or keys | Blocked. A command that names one asks | Blocked. A command that names one asks |
| Your own off-limits list | Blocked. A command that names it asks | Blocked. A command that names it asks |

- **ChatGPT** reads files with commands. The app puts a warning on the card when a command names a private file. In our tests every command asked, but Codex may run a simple reading command without asking.
- **The older Gemini CLI** has no block on reading. Do not use it with private files in this folder.
- **In a terminal,** your tool's own settings decide what asks. The block works in Claude Code and Antigravity CLI. In Codex and OpenCode it is only a written rule.

Your saved chats are treated as if they were on the off-limits list.

**Files that usually hold passwords or keys:** `.env`, key files (`.pem`, `.key`, `.p12`, `id_rsa` and similar), password stores (`.kdbx`, keychains), `credentials.json`, `.netrc`, and anything in `.ssh`, `.aws`, `.gnupg`, `.kube` or `.azure`.

## Add your own

Make a file called `me/config/off-limits.txt`. Put one file or folder on each line. `*` stands for anything:

```
me/domains/health
me/*.pdf
~/Documents/Legal
```

Setup asks about this too. Agents can read the list itself, so they see the names on it.

## Where it can fail

- It goes by name and place. A password in a file called `notes.md` is not noticed.
- If your list has anything on it, or you have saved chats, a search through a whole folder asks first. It may ask once too often. An unusual command can still get past it. Searches do not ask about key files, and can show lines from one.
- A script can open any file without naming it. If you allow a command, it runs as you and can do what you can do.
- Tools that you add yourself (MCP) are not checked.
- If Python 3 is missing, or the check fails or takes more than 10 seconds, nothing is blocked and you may not be told.

So keep passwords in a password manager. If an AI must never see a file, do not keep it in this folder.
