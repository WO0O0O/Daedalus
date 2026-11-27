# Case study: a stage-gated build pipeline, and QUIPU

A pipeline for taking a product idea to a tested local build, run with agents under human approval gates. Its fifth run produced **QUIPU**, a daily SQL puzzle game, live at https://quipu.wo0.dev.

This is the pattern behind the `project-builder` library agent (`core/library/project-builder.md`). The details below come from the author's own run notes and review files, rewritten and trimmed.

## The idea

One builder agent owns the stages. A read-only reviewer checks each stage exit. The human approves every decision in their own words, and nothing leaves the machine without a yes.

```mermaid
flowchart LR
  S0["Scan (optional)"] --> S1["1 Validate"] --> S2["2 Plan"] --> S3["3 Build"] --> S4["4 Audit"] --> S5["5 Release"]
  S1 -. "Reviewer reads clearance" .-> V["Reviewer (read-only)"]
  S2 -. "plan docs" .-> V
  S3 -. "tests and pasted proof" .-> V
  S4 -- "whole build" --> V
```

| Stage | Output | Exit condition |
|---|---|---|
| Validate | gap analysis and a clearance table (rivals, name, domain, licence), each row CLOSED or OPEN | A named user and channel, or a stop |
| Plan | requirements, data model, decisions log, a "feel table" for anything with a score | Human approves in their own words |
| Build | running local app, tests, change log | Tests and build green; slice reply quoted before bulk content |
| Audit | whole-build review after the last code change | PASS or PASS WITH GAPS |
| Release | launch checklist, name and domain checks re-run | Human approves each outward step |

## Gates that earned their place

- **Clearance before building.** A table of rivals, name, domain and licence checks. Rows that the budget could not cover stayed OPEN for the human to settle. The pipeline records this honestly: the formal exit was not met, the human chose to proceed, and the log says so.
- **Slice gate.** After the core logic, before bulk content, the human plays one day. Three rounds were needed. Early feedback was that the home screen lacked impact. The next round found a layout bug (the scene did not fill the width). The fix landed with a failing test written first.
- **UI gate.** A matrix of every screen state at three viewport sizes, checked by an automated click-through with a layout check, then trimmed to a handful of kept screenshots.
- **Changelog before rerun, deviation before code.** A script (`check-log-sync`) fails if a logged change has no matching row.
- **Never loosen a bar to reach green.** Each pass bar is tagged GATE (must hold) or SANITY (timing under load). Changed checks are named, never silent.
- **Local only until audit passes.** Deployment, domains, publication and accounts need the human.

## Review in practice

The run kept about fifteen saved review files, one per milestone or fix. Examples of what the Reviewer found:

- A worker guard for user-written SQL was bypassable. The Reviewer returned FAIL. The builder fixed it (every statement keyword-checked and counted before it runs, `EXPLAIN` refused, restart after a heap-limit read) and added twelve adversarial probe tests.
- A storage bug let one day's open run overwrite another's. The fix came with 23 hostile-input test cases.
- A pre-deploy review of the last change (a "skip" option on each case) returned PASS WITH GAPS: two low-severity test gaps, safe to deploy, gaps logged.

The Reviewer cannot run commands. The main session ran tests and pasted the exact output into each review request. A skipped check was listed, never hidden.

## QUIPU in brief

- A daily puzzle: five SQL cases a day. Some ask the player to write a query, some to read one and answer. Each is right or wrong; the day score is out of five and shareable.
- A real SQL engine (sql.js, WebAssembly, in a worker) runs the player's queries. Expected results are precomputed offline and checked by two independent engines.
- Static front end. Progress is stored in the browser. Accounts, payments and a database were dropped on purpose, each as a logged deviation from the default stack. Input checks and approval gates stayed.
- Test evidence at the last recorded run (author-reported, 2026-11): 168 unit tests, 53 engine cases and the click-through suite, all passing, output pasted in the status file.

## What to take from it

| Lesson | Where it shows |
|---|---|
| Put approvals in the human's words, with a date | A decisions log separates the human's quotes from the agent's reading |
| Keep the status file short | Capped at about 80 lines; history moves to an archive, quotes never do |
| A thin slice before bulk work | Three slice rounds caught look and layout problems before 50 cases were written |
| Reviewer on every stage exit | Two real defects caught before launch |
| Tools enforce the split | The reviewer has read, search and list only |

## Limits

One product, one author. The pipeline cost a lot of reviewer rounds. About 4 percent of context volume went to reviews (author-reported, 2026-11), which the author judged worth keeping. Which parts matter most is untested.
