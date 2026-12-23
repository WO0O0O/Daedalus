---
name: study-plan
description: Build a step-by-step plan to learn a subject or pass an exam, with a check at each step. Use when the user wants to learn something new, prepare for an exam or restart a course.
pack: career-learning
library: true
credit: NOTICE.md
---

# Study plan

Gets the user from their real level to a clear goal, in steps they can finish.

## Steps

1. Ask for the goal, the date if there is one, and the hours free each week.
2. Find the starting level. Ask three to five short questions, or set a small task. Do not rely on "beginner" alone.
3. For an exam, get the official syllabus and format. Ask the user to paste it if you cannot open it.
4. List what must be learned first, and what depends on it.
5. Split it into steps of one or two weeks. Give each step:
   - what the user will be able to do
   - one main resource
   - practice to do
   - a check that proves it, such as a problem or a short explanation
6. Compare the plan with the hours available. If it does not fit, cut topics or move the date. Say which.
7. Leave one week in five free for catching up.
8. Put review of old material into every week.
9. Write out the first session in full, so the user can start today.
10. Save the plan and a progress line for each step in `me/domains/learning/<subject>/`.
11. After each check, update the plan. If a check fails, go back a step.

## Rules

- Only recommend a resource you have opened, or one the user has. Otherwise mark it `not checked`.
- Say which resources are free and which are paid.
- Reading is not a check. The user must produce something.
- If experts disagree on the best order, say so and pick one.

## Done when

- Every step has a resource, practice and a check
- The hours add up to the time available
- The first session is ready to start

Evidence: untested
