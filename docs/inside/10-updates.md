# 10. Updates and releases

## The problem

Developers update with git. Most people do not have it. They download a ZIP, and that ZIP never changes by itself. The Update button solves this, and it must never cost anybody a file.

## What you see

When you open the page, at most once a day, Daedalus asks GitHub: "what is your newest release?" GitHub sees your internet address, as every website does, and nothing about you or your files. If there is one, a line appears in the sidebar. You read what is new, press **Update**, and the same page comes back after a minute or two. You can switch the daily look off, or go back to the version before.

A copy made with git never does this. There, `git pull` is the way.

## What happens inside

```mermaid
flowchart TB
  A["Look on GitHub"] --> B["Download the release"]
  B --> C{"Does every file match<br/>the release's own list?"}
  C -->|no| X["Stop. Nothing was changed"]
  C -->|yes| D{"Does it load here,<br/>in a folder of its own?"}
  D -->|no| X
  D -->|yes| E{"Copy me/ first.<br/>Complete?"}
  E -->|no| X
  E -->|yes| F["Close Daedalus"]
  F --> G["Keep the old files,<br/>then swap one by one"]
  G --> H{"Does the new version<br/>answer?"}
  H -->|yes| I["Done"]
  H -->|no| J["Put the old version back"]
```

## Why your files are safe

1. **One door.** Every one of the app's own files that the updater replaces or removes goes through one small function, `spot` in `app/update.py`. It refuses `me/`, links, and anything outside the folder. Files in `me/` inside a release are not even unpacked.
2. **A copy first.** `me/` is copied to `.update/copy/`. No copy, no update. It is removed the first time that you start Daedalus after 14 days, or at the next update.
3. **Tried first.** The new version must load on your computer before one file is changed. Whether it really works is checked after the swap, and the old version comes back if it does not.
4. **One step for each file.** At every moment a file is the old one or the new one, never half of each.
5. **A note about where we are.** If the power goes in the middle, the next start sees the note and puts the old version back.
6. **A real sign of life.** The new version counts as good only when its page has loaded in your browser. If that never happens, the third time that you open Daedalus brings the old version back.
7. **Your changes are kept.** If you changed one of the app's own files, your version goes to `.update/changed/`.

After an update the sync script runs, as after any change to your agents. It makes `me/roster.md` again. That is the only file in `me/` that is written. It also adds an empty standard file, such as `me/profile.md`, if you have none.

**Good to know:** going back to the version before changes the app, not `me/`. And a file that you delete yourself stays in `.update/copy/` until that copy is removed. A chat that you delete leaves it at once.

## The folder `.update/`

| Inside | Holds |
|---|---|
| `next/` | The new version while it is checked |
| `copy/` | `me/` as it was |
| `back/` | The app's files of the version before, for "go back" |
| `changed/` | Your versions of files that you had edited |
| small `.json` files | Settings, and how far an update is |

## `core/files.txt`

This list names every file of the app with a fingerprint (SHA-256). It answers three questions: did the download arrive complete, which files are ours and may be replaced or removed, and which of ours did you change?

So after **any** change to a file: `python3 scripts/list-files.py`. A test fails if you forget.

## How to publish a version

A push to GitHub reaches nobody who uses a ZIP. Only a **release** does. The steps are in [making a release](../releasing.md). In short: raise the number in `VERSION`, date the changelog, run the list and the tests, push, and press **Publish release** on GitHub with a tag such as `v0.2.0`.

**What protects people from a bad release?** The app only downloads from this project on GitHub, over a secure connection. But whoever can publish there can run code on the computers of the people who press Update. The fingerprints do not help against that, because they come in the same download. So the GitHub account is the key to everything: two-factor sign-in, and nobody else with the right to publish.
