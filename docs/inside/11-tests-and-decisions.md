# 11. Tests, limits and decisions

## How we know that it works

| Check | What it does | Command |
|---|---|---|
| Unit tests | 143 tests of the server, the chats, the cards, files, starting and updating | `python3 app/tests/test_app.py` |
| Page test | Opens the real page in Chrome and clicks through it | `node app/tests/page.mjs` |
| Team test | Builds teams from answers | `python3 scripts/test-build-team.py` |
| Off-limits test | Tries to reach private files | `python3 scripts/test-private-files.py` |
| Password test | Tries to write keys into files | `python3 scripts/test-secrets-guard.py` |
| List of files | Is `core/files.txt` right? | `python3 scripts/list-files.py --check` |
| Generated files | Do they match their source? | `python3 scripts/sync-adapters.py --check` |

`scripts/check-public.sh` is for the maintainer. It looks for private details before a push.

**Tests cost nothing,** because they use stand-ins: `fake_claude.py`, `fake_codex.py` and `fake_gemini.py` talk like the real tools but have no AI behind them. The weak point is clear: if a real tool changes how it talks, these tests still pass. So real chats are also needed after a big update of a tool.

**A test must be able to fail.** For an important fix, the old mistake is put back for a moment to see that the test catches it.

**A second look.** Large or risky changes are read by a reviewer that did not write them and that can only read.

## What is not tested

- Windows, Linux, and browsers other than Chrome.
- A double-click in Finder, and a ZIP that was downloaded with a browser.
- The install line, pasted into Terminal by a person, with the question about the Desktop, and on a Mac that has no Python yet.
- Gemini CLI with a real model, and the question card of ChatGPT with a real account.
- OpenCode: its files are made, but it was never run.
- The library skills on real tasks.
- A real power cut, and a disk that fills up in the middle.
- Your own key in a full chat.
- Speech with a real voice.
- A person who has never seen it, from download to first result. **This is the most useful test that is left.**

## Why is it built this way?

| Decision | Because | What it costs |
|---|---|---|
| Runs on your computer, not as a website | Your files stay with you, and there is no server to pay for or to be broken into | You must install something |
| Uses the AI makers' own tools | You sign in with the plan you have, and the tools already know how to work on files | We depend on how they talk, and that can change |
| Three AIs, not one | People have different accounts, and some are free | Three translators to look after |
| Text files, not a database | You can read, change, copy and move everything | Slower search. Fine for one person |
| No packages and no framework | Nothing to install, less that can break or be attacked | We write more ourselves |
| The app writes the words on a card | The AI could be wrong or fooled | Some commands get "the app does not know" |
| No "allow everything" | One tired click should not open it all | More cards |
| Setup without AI | Fast, free, always the same, nothing to approve | It cannot react to unusual answers. The first chat does that |
| Real names in files, gods on the screen | Other tools understand the files | A note is needed when you call a god by name |
| Pictures drawn by code | One style, small, and no rights of others | Harder to change than a picture |
| Updates only from releases | We decide when people get something | One more step for us |
| No counting of users | Privacy is the promise | We do not know what people struggle with unless they tell us |

## What could go wrong in future

| Risk | Sign | What to do |
|---|---|---|
| An AI tool changes how it talks | Cards or replies stop | Read its release notes, fix the one translator, release |
| People press Allow without reading | Somebody loses a file | Fewer, clearer cards. Never fewer checks |
| The GitHub account is taken over | A release that we did not make | Two-factor sign-in, delete the release, tell people |
| Setup is still too hard for beginners | Friends stop before the first message | Watch one person do it, and fix that step |
