# 6. The three AIs

Daedalus does not talk to an AI company itself. It starts a program that the company made and that you installed, and talks to that. You sign in there, so Daedalus never sees your password.

| You see | Program | Maker | How we talk to it | Our file |
|---|---|---|---|---|
| Claude | Claude Code | Anthropic | Its own JSON messages | `claude.py` |
| ChatGPT | Codex | OpenAI | "App-server", JSON-RPC | `codex.py`, `rpc.py` |
| Gemini | Antigravity CLI | Google | Agent Client Protocol, an open standard | `acp.py`, `rpc.py` |
| Gemini (experimental) | Gemini CLI | Google | The same | `acp.py`, `rpc.py` |

## One shape for all

Each tool speaks its own language. Each of our files is a translator with the same few jobs:

| Job | Name in the code |
|---|---|
| How to start the program | `_args` |
| Say hello, and open or resume a chat | `_hello` |
| Send a message | `_begin` |
| Understand what comes back | `_handle` |
| Say yes or no to a request | `_reply` |
| Stop | `_interrupt` |
| Refuse something that it cannot read | `_refuse` |

The rest of the app only knows "a chat" and its events. To add a fourth AI you write one more translator and an entry in `engines.py`.

## How each one is kept careful

All three can work without asking, if they are told to. Daedalus never tells them to, **but you may have done so yourself**: for ChatGPT and Gemini, your personal settings for those tools count here too. A command that you always allow there runs here without a card, unless you use your own key. For Claude, only the rules in this folder count. How each tool is made to ask is different, and this matters more than anything else on this page.

**Claude Code** is started in its default permission mode. Every request that needs a yes comes to the app (`--permission-prompt-tool stdio`). Your personal Claude Code settings are left out, so an "always allow" that you once gave somewhere else does not count here.

> Anthropic does not describe `stdio` in its public command list. An update could change it. If the app cannot read a request, it refuses.

**Codex** runs in its read-only sandbox, a fence from the system that stops changes, with the policy "untrusted", which means: ask about almost everything. It must ask before it changes a file or runs more than a simple reading command. If a command fails inside the fence, it may ask to run it outside. The card says so.

**Gemini tools** have modes, and only one of them, `default`, asks first. The app does not start a chat until the tool has confirmed that mode. If the tool leaves that mode later, the app ends it at once.

## Choosing the model

The list comes from the tool itself, so it shows what your account can use. It is asked for once and then remembered until you stop the app. Your choice is saved in `me/config/app.json`.

A new model carries on the same chat. A new AI starts a new chat, because one company's tool cannot read another's memory.

## Your own key

Some people pay for what they use with a key and have no plan.

- The key is held in memory and is gone when the app stops. It is never saved by the app.
- It is given to one tool only. Codex and Gemini CLI then get an empty settings folder of their own, so your normal sign-in is not touched.
- If a tool prints the key, the app replaces it with `[your key]`. A key that arrives in two pieces of a live reply can slip by.
- After a restart, a chat used with your own ChatGPT or Gemini CLI key can be read, but not carried on.
- It is not offered for Antigravity CLI, because we have not tested what that tool does with it.

A key is a password for your money. Commands that Claude or Gemini run could read it. An ordinary sign-in is safer.

## What the AI gets

- What you type, and the files that you add.
- `AGENTS.md`, and through it your profile, your roster and your own rules.
- Every file that it reads while it works.
- Short notes from the app: who "Hestia" is, and which files came with a message.

It does not get your other chats, or your off-limits files, as far as the app can see. ChatGPT and the older Gemini CLI can still read those: see [page 7](07-approvals-and-safety.md). The app never puts your key in a message, but see the warning above.
