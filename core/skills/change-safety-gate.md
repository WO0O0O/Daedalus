---
name: change-safety-gate
description: Relax, tighten or restore one of the safety gates, with a logged warning and a revert step. Use when the user asks to stop being asked about something, or to turn a relaxed gate back on.
manual: true
---

# Change a safety gate

The gates are defined in `AGENTS.md`. Users may relax gates 1 to 4. Two parts of gate 2 cannot be relaxed, in any scope: the Reviewer is read-only, and no agent grades its own work (producer and reviewer are different turns). Refuse any request to give the Reviewer write or shell tools, or to let an agent review its own work.

## Steps

1. Ask what the user wants to stop being asked about, and why. Restate it as a narrow rule. Prefer a narrow scope (one agent, one folder, one action) over turning a whole gate off.
2. Explain the risk in two sentences. Name what could go wrong in plain terms.
3. Ask for an explicit yes in the user's own words.
4. Append an entry to `me/gate-changes.md` using the format in that file: ID, gate, scope, what is relaxed, the warning text, status `ACTIVE`, and the exact revert step.
5. If the change affects one agent, add the narrow rule to that agent's hard rules in `me/agents/`.
6. Run `python3 scripts/sync-adapters.py`, then `--check`. Show the output.
7. Tell the user how to revert: "Ask the Architect to restore gate N". Reverting sets the entry to `REVERTED` and removes the narrow rule.

## Restoring

1. Find the entry in `me/gate-changes.md`. Set status to `REVERTED`. Keep the entry.
2. Remove any narrow rule you added to an agent.
3. Sync, check, show output.

## Never

- Relax gate 3 (secrets) for files that will be pushed anywhere.
- Relax gate 4 to allow live trading or a broker login without walking through the broker's own risk controls and the user confirming in writing that they accept the risk.
- Change a gate silently. Every change is logged.

## Done when

- The entry exists with warning and revert step
- Sync and `--check` exit 0
- The user confirmed the change in their words
