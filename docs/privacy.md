# Privacy in plain words

## What stays on your computer

- Everything personal is in one folder, `me/`: your profile, agents, notes and files. Git ignores it, so it is not uploaded with the rest.
- The maker of Daedalus cannot see your files, your chats or that you use it. Nothing is sent to them. (GitHub counts downloads, without names.)
- Updates never change `me/`.

## What leaves it

- **What you type, and every file an agent reads,** goes to the company behind the AI you chose: Anthropic, OpenAI or Google. What they keep, and whether they train on it, depends on your account with them. Check its privacy settings. A local model sends nothing.
- **A web search or web page** that an agent opens is seen by that site.
- **A private backup,** only if you say yes to one. It goes to your own GitHub account.

## What agents may touch

| Place | Read | Change |
|---|---|---|
| Your `me/` folder | Yes | Asks. You can allow it for the rest of a chat |
| The rest of the Daedalus folder | Yes | Asks |
| Anywhere else on your computer | Asks | Asks |
| Files that usually hold passwords or keys | Blocked | Blocked |
| Your own off-limits list | Blocked | Blocked |

This is how the browser app works with Claude and Gemini. ChatGPT asks before nearly every command, and that includes reading a file. In a terminal, your tool's own settings decide what asks.

**Files that usually hold passwords or keys:** `.env`, key files (`.pem`, `.key`, `.p12`, `id_rsa` and similar), password stores (`.kdbx`, keychains), `credentials.json`, `.netrc`, and anything in `.ssh`, `.aws`, `.gnupg`, `.kube` or `.azure`.

## Add your own

Make a file called `me/config/off-limits.txt`. Put one file or folder on each line:

```
me/domains/health
~/Documents/Legal
```

Setup asks about this too.

## Where it can fail

- It goes by name and place. A password in a file called `notes.md` is not noticed.
- A search through a whole folder, or a script that opens a file, can get past it. That is why commands ask first. Read them.
- The block works in Claude Code, Antigravity CLI and the browser app. In Codex or OpenCode in a terminal it is only a written rule.
- If you allow a command, it runs as you and can do what you can do.

So keep passwords in a password manager, and keep files that must never be seen outside this folder.
