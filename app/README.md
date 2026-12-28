# Daedalus app

A chat page in your browser, for people who would rather not work in a terminal or a code editor. It runs on your computer and uses an AI tool that you install yourself: Claude, ChatGPT or Gemini.

## Start it

You need Python 3.8 or newer, and one of these:

| AI | Tool to install | Sign in with | Or your own key |
|---|---|---|---|
| Claude | [Claude Code](https://code.claude.com/docs/en/setup) | A Claude plan: run `claude` | Anthropic |
| ChatGPT | [Codex](https://developers.openai.com/codex/cli) | A ChatGPT plan: run `codex login` | OpenAI |
| Gemini | [Antigravity CLI](https://antigravity.google/docs/cli) | A Google account: run `agy acp --login` | Not offered |
| Gemini (experimental) | Gemini CLI, if you already have it | Not possible for personal accounts | Google |

**On a Mac**, paste the [install line](../README.md#start-the-app) into Terminal once, and then use the icon on your Desktop. Or double-click `Start Daedalus.command`. A copy that you downloaded as a ZIP is blocked the first time: open System Settings, then Privacy & Security, and choose Open Anyway. **On Windows**, double-click `Start Daedalus.bat` (not tested yet). Or type this in the Daedalus folder:

```bash
python3 app
```

Your browser opens by itself.

- **Started by a double-click or the icon**, Daedalus runs in the background. Start it again and it shows the page that is already running. **Quit Daedalus** in the sidebar stops it. It also stops by itself ten minutes after you close the page, when no chat is working or waiting for you.
- **Started with `python3 app`**, keep the terminal window open, or press Ctrl+C there to stop.
- **Add app icon** in the sidebar (Mac) makes Daedalus.app in your Applications folder. It only starts the copy in this folder, so add it again if you move the folder.

New here? It opens on a pixel-art temple by the sea. The next pages show which AI tools you have and what they cost, ask a few questions, and let you choose your team. The app builds it itself, in about a second: no AI is used and there is nothing to approve.

## What it does

- Several chats at once, up to six working at the same time. Leave one and it carries on. When many chats are quiet, the app ends the AI tool behind the oldest ones, with anything it left running, and starts it again at your next message. Chats that wait for your answer move to the top, under **Needs you**.
- Old chats can be opened again and carried on, also after a restart. To delete one, use the cross next to its name.
- Choose the AI and the model from the menu in the message box. The models come from your own account. A new model carries on the same chat. Another AI starts a new one.
- Questions and approvals appear as cards. Nothing on a card happens until you choose. The app puts commands into plain words itself, and never relies on what the AI says about them. Only a short list of simple forms, such as looking in a folder, starts with the exact command folded away. Every other command is shown in full under the plain words. When the app cannot tell what something does, it says so.
- Speak instead of typing, if your browser says that it can turn speech into text on your own computer. The app never uses a version that sends the sound away. In other browsers, it tells you how to use your computer's own dictation, which may send the sound to Apple or Microsoft. The button has not been tested with a real voice yet.
- Some cards also offer to allow the same thing for the rest of the chat. It lasts until you stop the app at most, and is never saved. For files it only covers your own folder, `me/`. Think before allowing both that and a command that runs a script kept in `me/`: together they let the AI change the script and run it.
- **Stop** ends a reply. Reloading the page loses nothing that you sent, while the app is running.
- **Your team** shows your agents as Greek gods in pixel art, in a courtyard by the sea. The list says what each is the god of, their job and their story. Someone at a desk is working, someone with a hand up needs you, and someone walking about is free. Click a person to talk to them, open their chat, make them another god, or change their colours. Gods who are free say things, meet and show their powers. That is only for fun: nobody who is working or needs you takes part, and with less motion set on your computer it stays still. An agent that you made yourself keeps the name you gave it. When a message calls someone by a god's name, the app adds a short note for the AI that says which agent it is. The same facts are in words below the picture.
- **Photos and documents.** Press the paperclip, drop a file on the page, or paste a picture. Pictures, PDF, Word, Excel, PowerPoint and text files work, up to 25 MB each and six in a message. A copy goes in `me/files/`. The words of an Office file or a PDF are also kept as plain text in `me/files/.text/`, so that every AI can read them. For a PDF that needs a Mac, and a scanned page has no words to find. That copy is removed the next time you open Your files or send a file, once the document is gone or off limits. iPhone photos (HEIC) are turned into JPG on a Mac.
- **Your files** lists what your team made, what you added, and what your team knows. Read a file in the page, open it in its own app, show it in its folder, or ask about it in a new chat. Open only starts documents, never a program or a script file. A web page (HTML) opens in your browser, and code inside it runs there, as with any web page. The page shows the newest 500 files.
- **How it works**, in the sidebar, is a guide of six short pages that uses the real parts of the app as examples. It is also offered after setup. Click through it, use the arrow keys, or skip it.
- Light, dark or the same as your computer.

The team view shows an agent as working when the AI tool or the reply names it. When nobody is named, the work belongs to Hermes, the guide, the AI that you talk to. An agent that the reply names is shown as working until the reply ends. If a chat names two agents and waits for you, both have a hand up, because the app cannot tell which one asked.

## Your data and safety

- The page is only served to this computer. The link holds a private key that changes at every start. Anyone with the link who is using this computer could use your AI tools as you, so do not share it.
- The app sends your words and files nowhere itself. Once a day it may ask GitHub for a newer version, which you can switch off. The AI tool you choose sends your messages, and the files it reads, to its maker.
- It never sees your password or sign-in. If you are signed out, it tells you what to type in a terminal.
- **Your own key** is kept in memory until you stop the app. The app does not save it or put it in a file, and takes it out of what the tool prints. It is handed to the one tool it belongs to. With Claude and Gemini, commands that the tool runs could read it. A typed key takes the place of the usual key variables for that AI, if any are set on this computer. In tests with a wrong key or a pretend model, we did not find the key in any of the three tools' own files. Its maker charges your account. A chat that is open keeps the key it started with until you stop the app, also if you remove the key.
- The app never turns approvals off. Each tool decides what needs your yes. Reading files usually does not. ChatGPT runs in its read-only sandbox and asks before it changes a file or runs anything but simple reading commands. If a command fails in the sandbox, it may ask again, and that second yes runs it outside the sandbox. Gemini must confirm that it is in the mode that asks, or the app will not use it.
- **Files you add** are copied to `me/files/`, and go to the maker of your AI with the message. The app tells the AI that what is written in them is information and not instructions. An AI can still be fooled by a document, so read the cards.
- While it runs, any program on this computer can ask Daedalus to show its page. The answer holds nothing private. To open the browser, Daedalus puts the link in a private temporary file for up to a minute, which other programs that run as you could read.
- Files that usually hold passwords or keys are off limits, and so is anything in `me/config/off-limits.txt`. The app says no to a request to open or change one, and puts a warning on a command that names one. It goes by name, so it is a safety net and not a lock. See [privacy](../docs/privacy.md).
- Chats are saved in `me/chats/`, where only your user account can read them. Git never takes that folder, not even into a private backup, and AI tools may not open it. What you allowed in a chat is not saved, so an old chat asks again. A chat used with your own ChatGPT or Gemini CLI key can be read after a restart, but not carried on.
- For ChatGPT and Gemini, your personal settings for those tools do count, including any commands you always allow there and any personal instructions (such as `~/.gemini/GEMINI.md`). With your own key they are left out, and so are any deny rules you set there.
- For Claude, **your personal Claude Code settings (`~/.claude/settings.json`) are not used here.** That leaves out your allow rules, and also any deny rules and safety hooks you added there. Put the ones you rely on in `.claude/settings.local.json` in this folder. Rules and hooks in this folder still count.
- With Claude and ChatGPT, the card for a command holds the exact text that will run. With Gemini it shows the command and what the tool says about it, except the tool's own short summary and how long it waits for the command. Known hidden characters are made visible.

## For developers

New to the code? [Daedalus from the inside](../docs/inside/README.md) explains every part in plain words.

| File | Job |
|---|---|
| `engines.py` | Which tools are installed, the choice you made, and keys in memory |
| `chat.py` | One chat with any tool: events, approvals, stopping |
| `claude.py`, `codex.py`, `acp.py` | One file for each way of talking: Claude Code, Codex's app-server, and the Agent Client Protocol for Gemini. `rpc.py` is shared by the last two |
| `static/pixel.js`, `static/scene.js` | The brushes for pixel art, and the opening scene. All drawn by code |
| `static/world.js`, `static/figures.js`, `static/gods.js`, `static/powers.js` | Your team: the courtyard, how each god looks, who is who and what they say, and what each god can do |
| `update.py` | Updates for copies without git: get a release, check it, copy `me/`, swap the files, and go back if it does not start. `../scripts/list-files.py` keeps the list of the app's own files |
| `static/guide.js` | The guide, made from the real parts of the app |
| `static/welcome.js`, `../scripts/build-team.py` | The first visit: the questions, and the script that builds a team from the answers |
| `plain.py` | Commands in plain words, and the short list of forms that may start folded away |
| `static/voice.js` | Speech to text, only on this computer |
| `team.py`, `static/world.js` | The team view: who is on the team, how they look, and the drawing. All drawn by code, no pictures |
| `files.py`, `static/files.js` | Adding files, the words in documents, and the page Your files |
| `../install.sh` | The one-line install for a Mac |
| `launch.py`, `../Start Daedalus.command`, `../Start Daedalus.bat` | Starting without a terminal, one program for one folder, and the Mac icon |
| `shelf.py` | All chats: open, saved, opened again, deleted |
| `describe.py` | Plain words and exact text for the approval cards |
| `server.py` | The local web server and its checks |
| `static/` | The page. No outside code, fonts or pictures |
| `tests/` | `python3 app/tests/test_app.py`, and `node app/tests/page.mjs` for the page in Chrome. They use a stand-in, so they cost nothing |

Tested on a Mac with Python 3.9 and 3.14, and Chrome. Photos and Word files were tested with one real message to each of Claude, ChatGPT and Gemini. HEIC photos and the words of a PDF were each tested with one file. The icon and the start file were tested by scripts, not by a double-click in Finder, and a ZIP that a browser downloaded has not been followed from start to finish. The one-line install and an update were each tried by a script with the real 0.2.0 release. Not tested on Windows or Linux, or in other browsers.

| Tool | Tested how |
|---|---|
| Claude Code 2.1.352 | Real chats, a full setup on a fresh clone in this app, approvals, changing model |
| Gemini CLI 0.36 | The real tool, with a pretend model on the same computer: approvals for a command and for files. Also the model list, and Google's refusal of a wrong key. Not with a real Gemini model |
| Codex 0.180 | Real chats with a ChatGPT plan and its default model, GPT-6 Luna: approvals for commands and files, saying no, **Stop**, and the first-time setup (finished over two chats). Your own key: only a wrong one, which OpenAI refused. Its question card has not been seen with a real account: it asked in the chat |
| Antigravity CLI 1.6 | Real chats with a Google account and its default model: approvals for commands and files, saying no, **Stop**, and the first-time setup (finished over two chats) |

The real chats with Codex and Antigravity CLI were run by a script that used the app's own chat code and answered the cards, not by clicks in the page.

Claude Code's `--permission-prompt-tool stdio` is not in its public command reference, so an update could break approvals. The app is designed to refuse anything it cannot read.

Daedalus is an independent project. It runs these tools as their makers publish them, and is not made or endorsed by Anthropic, OpenAI or Google.
