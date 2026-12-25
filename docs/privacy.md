# Privacy in plain words

## What stays on your computer

- Everything personal is in one folder, `me/`: your profile, agents, notes and files. Git ignores it, so it is not uploaded with the rest.
- The maker of Daedalus cannot see your files or your chats. Nothing is sent to them. GitHub counts downloads, without names. They only see you if you star or fork the project, or open an issue.
- Updates never change `me/`.

## What leaves it

- **What you type, and every file an agent reads,** goes to the company behind the AI you chose: Anthropic, OpenAI or Google. What they keep, and whether they train on it, depends on your account with them. Check its privacy settings. A local model sends nothing.
- **A web search or web page** that an agent opens is seen by that site.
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
- A search through a whole folder usually asks if it covers something on your list, but not always. A command with a wildcard, such as `cat me/*/*.md`, can read a listed file without asking. Searches do not ask about key files, and can show lines from one.
- A script can open any file without naming it. If you allow a command, it runs as you and can do what you can do.
- Tools that you add yourself (MCP) are not checked.
- If Python 3 is missing, or the check fails or takes more than 10 seconds, nothing is blocked and you may not be told.

So keep passwords in a password manager. If an AI must never see a file, do not keep it in this folder.
