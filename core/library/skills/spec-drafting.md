---
name: spec-drafting
description: Turn a rough idea for software or a feature into a short, buildable spec with checks and clear limits. Use before building anything that takes more than an hour or two, or when a request is vague.
pack: code
library: true
credit: NOTICE.md
---

# Spec drafting

Settles what will be built, and what will not, before anyone writes code.

## Steps

1. Write one sentence: who it is for, what changes for them, and how you will know it worked. If you cannot, ask more questions.
2. If it touches existing code, read that code and its docs first. Follow what is already there.
3. Find the smallest version a real person would find useful. Move the rest to "later".
4. Write each requirement as something you can see: "Given X, when the user does Y, then Z happens."
5. Replace vague words. "Fast" becomes a time. "Easy" becomes a number of steps.
6. Decide what happens in these cases, or mark them out of scope: nothing there yet, bad input, something fails, very large amounts, no connection, two people at once.
7. Note data that is stored, who can see it, and anything secret or personal.
8. List what will not be built.
9. List open questions, and who decides each one.
10. Mark your own guesses `assumption`, and ask the user to confirm them.
11. Break the work into steps. Each step ends with something that can be checked.
12. Save the spec in the project folder. Ask for approval before building.

## Rules

- Keep it to two pages. Link to detail.
- Give one decided answer where you can. Mention the second choice in one line.
- Never add a requirement the user did not ask for without marking it.

## Done when

- Someone who did not write the spec could test each requirement
- Out of scope and open questions are both listed
- The user has approved it in their own words

Evidence: untested
