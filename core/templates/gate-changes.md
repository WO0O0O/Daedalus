# Gate changes

No gate is relaxed. The base gates in `AGENTS.md` apply in full.

Only entries with status `ACTIVE` change anything. The Architect adds entries through the `change-safety-gate` skill. The Reviewer's read-only rule and the no-self-grading rule cannot be relaxed.

## Entry format

```
### G-001: <short title>
- Gate: 1 | 2 | 3 | 4
- Scope: <agent, folder or action>
- Relaxed: <exactly what no longer needs approval or is allowed>
- Warning shown: <the risk, in plain words>
- Date and user words: <date> | "<what the user said>"
- Status: ACTIVE | REVERTED
- Revert: ask the Architect to restore gate <n>, then remove <narrow rule> from <file>
```
