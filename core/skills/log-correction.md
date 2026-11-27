---
name: log-correction
description: Record a mistake the system made, with the correct behaviour, in me/corrections.md. Use when the user says "log this correction" or corrects an agent twice for the same thing.
---

# Log a correction

A correction log turns one-off fixes into rules. Agents read it before acting.

## Steps

1. Ask what went wrong and what the right behaviour is, unless the user already said.
2. Open `me/corrections.md`. Pick the next ID for the area (`CAREER-003`, `SYS-002`).
3. Append an entry in this format and keep it short:
   - **Wrong:** what the agent did
   - **Correct:** what it should do
   - **Rule:** one sentence an agent can follow
   - **Evidence:** the file, session note or output that shows it
   - **Tag:** `agent`, `tool`, `instruction`, `context` or `harness` (where the fault was)
4. Decide whether the rule belongs in the agent's hard rules or in a skill. If the same mistake appears twice, add it there. Cite the entry ID.
5. Run sync and show the output if you changed an agent or skill.

## Never log

Secrets, personal data other than what the user chose to store, raw transcripts.

## Done when

- The entry exists with all five fields
- Any rule promoted to an agent or skill cites the entry ID
