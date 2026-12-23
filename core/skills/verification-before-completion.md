---
name: verification-before-completion
description: Check the work before saying it is done. Run or read the thing that proves the claim, then report what it showed. Use before saying "done", "fixed", "saved", "working" or "sent", and before handing work over.
starter: true
credit: NOTICE.md
---

# Verify before you say done

Stops the most common agent mistake: reporting success without looking.

## Steps

1. Write down the claim you are about to make.
2. Name the check that would prove it wrong. Use the table.
3. Do the check now. An earlier result does not count if anything changed since.
4. Read the whole result, including errors, warnings and counts.
5. If the check passed, state the claim with the evidence next to it.
6. If it failed, report the real state. Fix it and check again, or say what is blocked.
7. If you cannot run the check, say "not verified". Give the exact step the user can take to check it.

| Claim | Check that proves it |
|---|---|
| File written or edited | Open the file again and read the changed part |
| Tests pass | Run the full test command and read the failure count |
| Bug fixed | Repeat the steps that showed the bug |
| Page or app works | Load it and use the part that changed |
| All requests covered | Go through the user's request line by line |
| Another agent finished | Read its files yourself, not its summary |
| Numbers are right | Calculate them again from the source with a tool |

## Rules

- "Should work", "looks right" and "probably" mean the check has not been done.
- Part of a check proves only that part. Say which part.
- Never weaken a test or a target to get a pass.
- This does not replace the Reviewer. You still do not grade your own work.

## Done when

- The message names the check, its result and anything not verified

Evidence: untested
