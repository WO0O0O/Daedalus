# 3. From start to stop

The life of Daedalus in seven stages, then one message followed all the way through.

```mermaid
flowchart LR
  A["1 Double-click"] --> B["2 The page opens"] --> C["3 Set up a team"] --> D["4 Chat"] --> E["5 Approve"] --> D
  D --> F["6 Leave and come back"] --> D
  D --> G["7 Quit or update"]
```

## Before stage 1: the install

On a Mac, one line in Terminal fetches `install.sh` and runs it. It looks for Python, asks GitHub for the newest release, unpacks it beside its final place, checks that it loads, and only then gives it the name `Daedalus` in your home folder. It makes the icon in Applications, puts a link to it on your Desktop, and opens Daedalus. If that folder already holds a Daedalus, it changes nothing in it.

**Why not only a ZIP?** A Mac marks what a browser downloads, and blocks a marked program that has no paid Apple signature. Terminal's download command does not add that mark.

## Stage 1: the double-click

1. `Start Daedalus.command` looks for Python 3.8 or newer. If there is none, it says how to get it.
2. It runs `python3 app --background`, which lives in `app/__main__.py`.
3. **Was an update cut off?** If so, the old version is put back before anything else is loaded.
4. **Is it already running?** It asks the ports 8750 to 8769 on this computer: "are you the Daedalus of this folder?" If one says yes, that one shows its page again.
5. If not, it starts a new copy in the background and waits until it answers.
6. The new copy makes a **private key**: 43 random characters, new at every start. Only after an update is the old one used again, so that your open page carries on.
7. It opens your browser with a link such as `http://127.0.0.1:8750/#the-key`.

`127.0.0.1` always means "this computer". Nobody else can open that address.

The link is not given to the browser directly, because other programs could then see the key in the list of running programs. Daedalus writes a small private file that sends the browser on, and deletes it after a minute.

## Stage 2: the page opens

1. The browser asks for the HTML, the styles and the scripts.
2. The page takes the key out of the address bar and keeps it in this tab only.
3. It opens one long connection, `/api/events`, that stays open. The server sends news through it.
4. It asks which AI tools are installed and whether you are signed in.
5. It decides what to show:

| Situation | You see |
|---|---|
| No team, and no chats yet | The opening scene and setup |
| No AI tool installed | "Which AI do you want to use?" with help |
| Not signed in | What to type to sign in |
| All good | "What do you need done?" |

## Stage 3: setup

The five steps are: which AI, your name and situation, what you want help with, your own words, and your team. No AI is used, so there is nothing to approve. The questions take a few minutes. Building the team takes about a second.

When you press **Build my team**, the page sends your answers to the server, which runs `build` in `scripts/build-team.py`:

1. Checks that the answers do not hold a password or key.
2. Writes `me/profile.md` from your answers.
3. Copies each chosen agent from `core/library/` to `me/agents/`, with a few lines about you.
4. Makes a folder in `me/domains/` for each part of your life.
5. Copies the skills that belong to those agents.
6. Runs the sync script, so that every AI tool can see the team. Then it checks the result.
7. Only then writes `setup: done` in `me/AGENTS.md`.

A file that you have filled in is never replaced. Setup only adds to your off-limits list, fills in the blank profile form, and marks setup as done.

## Stage 4: one message, step by step

You type **"Ask Hestia for three easy dinners, and save a shopping list"** and press Enter.

```mermaid
sequenceDiagram
  participant Y as You
  participant P as Page
  participant S as Server
  participant T as AI tool
  participant C as AI company
  Y->>P: type and press Enter
  P->>S: /api/send (text, files, names)
  S->>S: check the key, the size and the files
  S->>T: start it if needed, pass on the message
  T->>C: your words, and what it has read
  C-->>T: the answer, piece by piece
  T-->>S: pieces of text, steps
  S-->>P: events
  P-->>Y: words appear
  T->>S: may I write shopping-list.md?
  S-->>P: a card
  Y->>P: Allow once
  P->>S: /api/answer
  S->>T: yes
  T->>T: writes the file
  T-->>S: finished
  S->>S: save the chat
```

In words:

1. **The page** empties the box. It looks for gods' names in the text and finds Hestia. It sends the text and "Hestia is `home-and-travel`" to `/api/send`.
2. **The server** checks the key, the address, the size and that every named agent exists. If six other chats are working already, it says no.
3. **The chat** records an event of the kind `user`. It adds a short note for the AI that says which agent Hestia is. You do not see this note in the chat.
4. **The AI tool** is started if it is not running. The message goes in as one line of JSON.
5. **The tool reads `AGENTS.md`** and through it your profile and roster. That is how it knows your team and the rules.
6. **It passes the job to the agent**, and writes a line such as `→ home-and-travel: three dinners`. The server sees this, and Hestia walks to a desk in the team view.
7. **Text comes back in pieces.** Each piece is an event of the kind `delta`. When the whole paragraph is there, one `text` event takes the place of the pieces.
8. **It wants to write a file**, so it asks. That is stage 5.
9. **It finishes.** A `done` event arrives, the chat is saved, and Hestia is free again.

## Stage 5: an approval

1. The tool stops and sends a request with an ID.
2. The server checks the off-limits list. If the file is on it, the answer is no, and you see a line that says so.
3. Otherwise it builds a card: a title, plain words, warnings, and the exact text.
4. The chat moves to **Needs you** in the sidebar. Hestia puts her hand up.
5. You choose **No**, **Allow once**, or sometimes **Allow changes in me/ in this chat**.
6. The answer goes back to the tool, and the card becomes one line: "Allowed: Create shopping-list.md".

Each card can be answered once. With ChatGPT and Gemini, if what the card shows changes after you were asked, the app says no for you. More on [page 7](07-approvals-and-safety.md).

## Stage 6: leave and come back

- **Another chat:** the one that you leave carries on. What you had typed stays in its box.
- **Reload the page:** the server still has every event, sends them all again, and the page looks the same. Words that you typed but did not send are lost.
- **Close the page:** Daedalus keeps running. If you started it by a double-click or the icon, it ends after ten minutes without a page, unless a chat is working or waiting for you.
- **After a restart:** saved chats are in the sidebar. Opening one loads it from `me/chats/`. Your next message wakes the AI tool, which carries on with its own memory of that chat. What you had allowed is forgotten, so it asks again. A chat used with your own ChatGPT or Gemini CLI key can be read, but not carried on.

## Stage 7: quit

**Quit Daedalus** warns you first if somebody is working. Then the server closes, chats are saved, the AI tools are ended and temporary folders are removed. An update uses the same path: see [page 10](10-updates.md).
