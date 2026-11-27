# Thesis

The design rests on a short list of ideas. Most come from running a personal agent system for months and logging what failed. Some come from published research. The research is evidence for the direction, not proof: most studies use benchmarks, small samples and one model family, and few test a setup like this one.

## The ideas

1. **Files beat memory.** Put facts, status and progress in files that an agent reads first. Compressing or summarising a session loses detail. Several studies found file-backed state helped and context compression hurt.
2. **Separate the checker from the maker.** A reviewer that cannot edit, and does not grade its own work, finds more. A shallow check that only looks at form is common and weak. Check against the real goal.
3. **Use code for exact work.** Numbers, merges and counts belong in scripts. Language models estimate.
4. **Fewer agents.** Splitting a task helps only when the parts can run without each other's output. More agents and deeper nesting did not help on the tasks tested. Add an agent for a role with its own tools, context or checks.
5. **Small, itemised updates.** Grow rules and notes by adding short entries. Full rewrites of a long file can erase useful detail.
6. **Rules are assumptions.** Each rule encodes a belief about what the model cannot do. Re-test rules when models change.
7. **Log failures.** A short correction log, with the wrong action, the right one and the rule, turns one fix into a lasting fix.
8. **Gates before outward actions.** Sending, publishing, spending, deleting and pushing need a human yes.

## Sources

Summarised from reading notes on eight papers and posts. Titles and authors are given; the notes are the author's, not an independent review.

| Source | One-line takeaway |
|---|---|
| Anthropic Labs, "Harness design for long-running application development" (2026) | A separate, tuned evaluator that tests the live result lifted quality at much higher cost. Harness parts go stale as models improve. |
| Fan et al., "An Empirical Study of Harness Design for Coding Agents" | Context management matters most when the window is tight. Planning helps weaker models. |
| Zhang et al., "Agentic Context Engineering" (ICLR 2026) | Grow context with small itemised updates. Full rewrites can collapse it. |
| Fox et al., "PRO-LONG" | Keep a full append-only log and search it with code. |
| Yuan et al., "Rethinking Multi-Agent Collaboration: When More Is Less" | Splitting work helps only for loosely coupled parts. |
| Pan et al., "Natural-Language Agent Harnesses" | Short text policy plus code for exact work. File-backed state helped. Compression hurt. |
| Srikanth et al., "Recursive self-improvement of AI research agents" | A self-rewriting agent stayed useful under a hidden score and a fixed budget. |
| Cemri et al., "Why Do Multi-Agent LLM Systems Fail?" (NeurIPS 2025) | Fourteen failure modes. Verification is often shallow. |

One further essay on checking tools before trusting them was read for analogies only.

## Proposals not adopted

The notes also contain proposals: hidden test cases for skills, failure-mode tags on the correction log, a routing test for splitting work, "done when" lines in agent files, and a goal-level check in review. None is adopted. Each came with a test and a pass criterion, and none has been run. They are listed so a reader does not mistake them for features.

## Where the template applies them

| Idea | In Daedalus |
|---|---|
| Files beat memory | `me/` progress and status files; agents read them first |
| Separate checker | `reviewer` has read, search, list only; sync enforces it |
| Code for exact work | sync script, secrets scan, check scripts |
| Fewer agents | Router/Planner only at five or more agents |
| Itemised updates | `log-correction` appends short entries |
| Rules are assumptions | `docs/case-studies/self-auditing-system.md` shows an audit that found unused parts |
| Gates | `AGENTS.md` gates and `change-safety-gate` |
