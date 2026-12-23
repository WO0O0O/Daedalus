---
name: deploy-checklist
description: Take an app from working locally to live, by testing the real build first and then checking the live site. Asks before deploying. Use when the user wants to deploy, publish a site, or fix a failed deploy.
pack: code
library: true
manual: true
credit: NOTICE.md
---

# Deploy checklist

Finds problems on this computer first, and proves that the live site works.

## Before you start

You need a shell. Without one, give the user each command and ask for the output. Deploying is an outward action, so gate 1 applies.

## Steps

1. Check that the work is saved in git, and that the tests pass. Show the output.
2. Run the real production build, not the development server.
3. If it fails, read the first error. Fix one thing, then build again.
4. Check the usual causes: missing settings, a package listed only for development, upper and lower case in file names, `localhost` in the code, a different language version.
5. List every setting the app reads. Mark each one: needed to build or to run, and secret or public.
6. Check that no secret is in the code or in a setting that reaches the browser.
7. If the database changes, check that there is a backup and a way back.
8. Write down how to go back to the previous version.
9. Show the user what will go live, where, and any cost. Wait for a yes.
10. Deploy. Read the log to the end.
11. Open the live address. Load the main pages and use one feature that needs the server.
12. Read the live logs for new errors.
13. If it is broken, tell the user and offer to go back to the previous version.
14. Note what was fixed, so the next deploy is easier.

## Rules

- The user enters secrets in the host's settings page. Never put one in a command, a file or the chat.
- "Build passed" does not mean "live and working".
- No deploy, domain change, paid plan or database change without a yes for that action.

## Done when

- The live address was opened, and what was tested is listed
- The way back is written down
- Settings the user still has to add are listed by name

Evidence: untested
