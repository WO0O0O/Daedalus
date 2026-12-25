---
name: exposed-secrets-audit
description: Check the user's own app or repository for leaked keys, open databases, unprotected routes and public files, ranked by who could reach them. Use before a launch, before making a repo public, or after a key may have leaked.
pack: code
library: true
credit: NOTICE.md
---

# Exposed secrets audit

Looks for the few mistakes that cause most leaks in small apps.

## Before you start

Confirm that the user owns the project. You need to read the code. Without a shell, skip the history and build checks and list them as not done.

## Steps

In every search, output the file name and line number only, never the matching text. For example: `grep -rnE '<pattern>' . | cut -d: -f1,2`. For history, list the commit and file only.

1. **Browser code.** Search the source and the built files for keys and tokens. Anything sent to the browser is public, including variables with prefixes such as `NEXT_PUBLIC_`, `VITE_` or `REACT_APP_`.
2. **Repository.** Look for `.env` files and key files by name, without opening them. Look for passwords in settings or sample data. Check `.gitignore`.
3. **History.** Search past commits too. A deleted key is still in the history.
4. **Database.** Ask what a visitor with no account should see. Then read the access rules and check that they allow only that. Look for tables with row security off, or rules that are always true.
5. **Routes.** For each route that reads or changes data, check that it confirms who is asking and that the record is theirs.
6. **Files.** Check for public storage, guessable links, and uploads with no size or type limit.
7. **Logs and errors.** Check that they do not print secrets or personal data.
8. Rank each finding by who can reach it: anyone, any signed-in user, or an admin.
9. For each, give the file and line, what it exposes, and the smallest fix.
10. Put leaked keys first. The user must replace the key at the provider, then fix the code.

## Rules

- Never print a secret or any part of it. Give the file, the line and the kind of key.
- Read only. Do not try a found key, and do not send test attacks to a live site.
- Never test a system the user does not own.
- Rewriting git history is hard to undo. Explain it and ask first.
- A clean result means "nothing found in these checks", not "secure".

## Done when

- Each of the seven areas is marked checked or not checked
- Each finding has a file and line, who can reach it, and a fix
- Keys to replace are listed first, and no secret appears in the report

Evidence: untested
