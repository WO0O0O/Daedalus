---
name: test-driven-development
description: Write a failing test first, then just enough code to pass it, then tidy up. Use when adding a feature, fixing a bug or changing behaviour in a project that has tests or should have them.
pack: code
library: true
credit: NOTICE.md
---

# Test-driven development

If you never saw the test fail, you do not know that it tests anything.

## Before you start

Find the project's test command and run it once. Record what already fails. If there is no test setup, propose the simplest one for the language, and ask before you install anything.

## Steps

1. Pick one small behaviour. Write its name as a sentence: "rejects an empty email".
2. Write one test for it. Use the real code. Fake only slow or outside parts.
3. Run that test. It must fail, and because the behaviour is missing. A typo or an import error does not count.
4. If it passes straight away, the test proves nothing new. Fix the test.
5. Write the least code that makes it pass.
6. Run that test, then the full suite.
7. If something fails, fix the code, not the test.
8. Tidy names and repeated code while everything stays green. Add no new behaviour.
9. Go back to step 1 for the next behaviour. Do not write all the tests at once.

For a bug, the first test reproduces the bug.

## When to skip it

Ask the user first. Good reasons: a throwaway experiment, generated code, settings, pure layout.

If you already wrote the code, say so. Then write the test, break the code on purpose, and check that the test fails.

## Rules

- Never delete, skip or loosen a test to get green. If a test is wrong, explain why and ask.
- Test what the code does, not how it does it.
- A test that is hard to write often means the design is hard to use. Say so.

## Done when

- Each new behaviour has a test that you saw fail first
- The full suite output is shown, with the count of passes and failures
- Failures that were there before you started are listed apart

Evidence: untested
