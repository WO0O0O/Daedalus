# Making a release

For the maintainer. People who downloaded a ZIP only get what is in a release. A push to `main` reaches nobody by itself.

1. Put the new number in `VERSION`, for example `0.3.0`. It must be higher than the last one.
2. In `CHANGELOG.md`, change `## Unreleased` to `## 0.3.0 (2026-01-31)` with today's date.
3. Run `python3 scripts/list-files.py` and the tests, and commit.
4. Run `python3 scripts/list-files.py --release`. It compares the commit with the list. Then push to `main`.
5. On GitHub: **Releases**, **Draft a new release**, tag `v0.3.0` on `main`. Write a few plain lines about what is new: people read them before they press Update. Publish it.
6. Try the button yourself, in a copy made from the ZIP of the version before.

Anyone who can publish a release here can run code on the computers of the people who press Update. Protect the GitHub account with two-factor sign-in, and give nobody else the right to publish.

If a release is bad, delete it on GitHub so that nobody else gets it, and publish a higher number with the fix. The app never goes to a lower number by itself.
