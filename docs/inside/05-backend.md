# 5. The server

The server is the Python program in `app/`. It uses only what comes with Python, so there is nothing to install. It answers the page, runs the AI tools, and is the only part that reads and saves your files for the app.

## The files

| File | Job |
|---|---|
| `__main__.py` | Starting and stopping |
| `launch.py` | Finding a copy that already runs, starting in the background, the Mac icon |
| `server.py` | Every address that the page can ask for, and the checks on each request |
| `shelf.py` | All chats: open, saved, opened again, deleted |
| `chat.py` | One chat with any AI tool |
| `claude.py`, `codex.py`, `acp.py`, `rpc.py` | How to talk to each tool ([page 6](06-ai-tools.md)) |
| `engines.py` | Which tools are installed, your choice, and keys |
| `describe.py`, `plain.py` | What an approval card says ([page 7](07-approvals-and-safety.md)) |
| `files.py` | Adding, listing and reading your files |
| `team.py` | Who is on the team, and how they look |
| `update.py` | Updates ([page 10](10-updates.md)) |

## How the parts hold each other

```mermaid
flowchart TB
  H["Handler<br/>one for each request"] --> A["App<br/>one for the program"]
  A --> SH["Shelf<br/>all chats"]
  A --> EN["Engines<br/>tools, choice, keys"]
  A --> UP["Updates"]
  SH --> C1["Chat"]
  SH --> C2["Chat"]
  C1 --> T1["Claude Code"]
  C2 --> T2["Codex"]
```

## Four checks before anything happens

Being "local" is not enough. A website that you have open could try to send requests to your own computer. So each request passes these checks, in this order:

1. **Host.** The request must be addressed to `127.0.0.1` or `localhost`, with the right port. This stops a trick where a website's name is pointed at your computer.
2. **Origin.** If the browser says which page sent the request, it must be our page. For every change it must say so.
3. **Key.** Every address that starts with `/api/` needs the private key in a header, a line that travels with the request.
4. **Shape and size.** The right type, not too long, and every value checked.

The page itself also comes with strict rules for the browser (its technical name is "content security policy"): only our own scripts, no other sites, not inside another page.

Files of the page come from a **fixed list** in `server.py`. The address in a request is never used as a path, so nobody can ask for `/../../secret`.

## Every address

**Without the key**

| Address | Does |
|---|---|
| `GET /`, `/app.js`, `/app.css` and the others on the list | Gives the page |
| `GET /hello` | "I am the Daedalus of this folder, version x". The folder is a code, not its name |
| `POST /open` | Shows the page in the browser. Used by a second double-click |

**Asking for something** (`GET`, with the key)

| Address | Gives |
|---|---|
| `/api/status` | Tools, sign-in, the chosen AI and model, whether setup is done |
| `/api/models` | The models that your account can use |
| `/api/welcome` | What setup needs: tools, choices, agents |
| `/api/team` | Agents and their looks |
| `/api/files`, `/api/file` | The list of your files, or one file |
| `/api/update` | The version, and whether there is a newer one |
| `/api/events` | The long connection with all news |

**Doing something** (`POST`, with the key)

| Address | Does |
|---|---|
| `/api/new`, `/api/delete` | Starts or deletes a chat |
| `/api/send`, `/api/stop` | Sends a message, or stops a reply |
| `/api/answer` | Answers a card |
| `/api/setup` | Starts the first talk: "Get to know me" or the setup in chat |
| `/api/build` | Builds the team from the setup answers |
| `/api/choose`, `/api/key` | Chooses the AI and model, or takes a key |
| `/api/add`, `/api/drop` | Adds a file, or takes it off again before it is sent |
| `/api/open`, `/api/reveal` | Opens a document, or shows it in its folder |
| `/api/look` | Saves how the team looks |
| `/api/icon` | Makes the Mac icon |
| `/api/update` | Looks for, starts or undoes an update |
| `/api/quit` | Stops the program |

The codes in an answer: 200 is fine, 400 is a bad request, 403 is not allowed, 404 is not found, 409 is "not possible now", 413 is too big, 429 is "too many chats at work" and 500 is "something broke".

## The long connection

`/api/events` stays open as long as the page does. The server sends one line of JSON for each event. The page says which number it saw last, so after a break it gets only what is new. Every 15 seconds an empty line shows that both sides are alive.

This connection has a second use: the server counts them. No connections means no page, and that starts the ten-minute clock if Daedalus runs in the background. Started with `python3 app` in a terminal, it runs until you stop it.

## One chat: `chat.py`

A `Chat` is one conversation and the program behind it.

```mermaid
stateDiagram-v2
  [*] --> Empty
  Empty --> Working: you send a message
  Working --> Waiting: it asks something
  Waiting --> Working: you answer
  Working --> Quiet: finished, stopped or failed
  Quiet --> Working: you send another
  Quiet --> Asleep: its program is ended to save memory
  Asleep --> Working: you send another
```

Three helpers (threads) run beside each program: one reads its messages, one writes to it, one collects its error lines. They are separate so that a slow program can never freeze the page.

- **Stop** asks the tool politely. If it has not stopped after ten seconds, its program is ended.
- **If the tool crashes**, you see that it stopped, with the last error lines. Your next message starts it again.
- **A message that we cannot read** never freezes a chat, and never counts as yes.

## All chats: `shelf.py`

| Rule | Number |
|---|---|
| Chats that may work at the same time | 6 |
| Quiet chats whose program stays awake, for a fast reply | 4 |
| Chats in the sidebar | the newest 300 |

**How a chat is saved.** One file in `me/chats/`, named with a random ID. The first line describes the chat. Each line after that is one event. It is saved when you send, when a question comes or is answered, and at the end of a reply.

Saving writes a new file next to the old one and then swaps them. So if the app crashes in the middle, the last good version is still there. A power cut at that moment is not covered. Only your user account can read these files, and git ignores the folder.

**The AI tool also has its own memory of the chat.** Our file is what the page shows. The tool's memory is what lets it carry on. If the tool has lost its memory, you can still read the chat, and the app says so.

## Files: `files.py`

**Adding.** The file is checked (kind, size, name) and copied to `me/files/`. A name that is taken gets a number, so nothing is replaced. iPhone photos become JPG on a Mac.

**Words in documents.** Not every AI tool can open a Word file. A `.docx`, `.xlsx` or `.pptx` file is really a ZIP with XML in it, so Python takes the words out. For PDF it asks macOS. The words are kept in `me/files/.text/`.

**A document is information, not orders.** The app tells the AI so. For ChatGPT, the words go inside the message between a START and an END mark that is random each time, so a document cannot pretend to have ended.

**Listing.** Only files in `me/` that may be seen: not the system's own folders, not hidden files, not links, not off-limits files. A request for a file must match this list exactly.

| Limit | Number |
|---|---|
| One file | 25 MB |
| Files in a message | 6 |
| Files in the list | the newest 500 |
| Words taken from a document | 400,000 characters |
| Words inside a message | 40,000 characters. A longer document goes as a separate text file |
| An Office file when unpacked | 40 MB, against files that are made to explode |
| One message | 100,000 characters |

## Starting and stopping

One folder has one Daedalus. Two would write the same files at the same time.

`launch.py` finds a copy that is running with `/hello`. The answer holds a code made from the folder's place, so two copies in two folders do not mix each other up.

A program that is started by an icon does not know where your tools are. So the server asks your own shell for its list of places, and adds the usual ones.
