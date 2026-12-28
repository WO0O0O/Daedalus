# Making a release

For the maintainer. People who downloaded a ZIP only get what is in a release. A push to `main` reaches nobody by itself, with one exception: `install.sh`. New people run it straight from `main`, so test it before you push a change to it. It installs the newest release, not `main`.

1. Put the new number in `VERSION`, for example `0.3.0`. It must be higher than the last one.
2. In `CHANGELOG.md`, change `## Unreleased` to `## 0.3.0 (2026-01-31)` with today's date.
3. Run `python3 scripts/list-files.py` and the tests, and commit.
4. Run `python3 scripts/list-files.py --release`. It compares the commit with the list. Then push to `main`.
5. On GitHub: **Releases**, **Draft a new release**, tag `v0.3.0` on `main`. Write a few plain lines about what is new: people read them before they press Update. Publish it.
6. Try the button yourself, in a copy made from the ZIP of the version before.

Anyone who can publish a release here can run code on the computers of the people who press Update. Anyone who can push to `main` can do the same to people who use the install line. Protect the GitHub account with two-factor sign-in, and give nobody else the right to publish or to push.

## What every version must keep

The version that people have now decides if the next one works. It asks these addresses with the header `X-Daedalus-Key`, and takes the update back if one fails:

- `/hello`, with `daedalus` and `version` in the answer
- `/`, `/app.js`, `/api/team` and `/api/update`, with `version` in the last one

The page must also ask `/api/update?page=1` when it has loaded. If it never does, the third time that Daedalus is opened brings the old version back. `python3 app --check` must print the version, and `--quiet --resume PORT` must read the key from its input. `app/update.py` must keep the functions `cut_off`, `recover` and `let_go`: `app/__main__.py` uses them to mend a cut-off update, and the two files may then be from different versions. A test checks this list. To change any of it, first release a version that accepts both the old way and the new one.

## If something goes wrong

If a release is bad, delete it on GitHub so that nobody else gets it, and publish a higher number with the fix. The app never goes to a lower number by itself.
