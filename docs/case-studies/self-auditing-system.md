# Case study: a system that audits itself

An agent system drifts. Instructions go stale, helpers sit unused, and the agent that maintains the system grades its own edits. This study shows how the author's private system audited itself and kept a correction log. The Architect agent in this template does the same job.

## The correction log

A short file, one entry per mistake: what went wrong, what is right, the rule, the evidence. Every agent reads it before acting. Three entries about the system itself:

| ID | Wrong | Rule |
|---|---|---|
| SYS-A | Time-sensitive data (positions, dated figures) written into structural files that describe where things live | Structural files say what a file is for, not what is in it. Dated facts go in domain files |
| SYS-B | The "current working context" section of the state file listed finished tasks as open | Update the state file at every sync. Flag a stale one in every audit |
| SYS-C | System-building work (new skills, agent edits) done inline in the main session, with no agent and review only after everything was written | System changes go to the system agent. Plan first, get approval on open decisions, review before declaring done |

Lesson: a log of three short entries, read every time, changed behaviour more than a long guideline did. The same file asks for a quarterly pass: which area has the most entries, does any entry repeat across areas, does an old entry keep recurring.

## The audit

A structured pass over the whole agent system, written by the architect agent, reviewed separately. Verdict: **PASS WITH GAPS**. The structure was sound (least-privilege tools, a read-only reviewer, CI checks). The skill layer was mostly decorative.

### Top findings

1. **Only 3 of 9 agents could reach any skill.** Seven had a tool allowlist without the `Skill` tool. Three preloaded one skill each, but their text never told them to use it at the right step.
2. **A local belief was wrong.** The notes said subagents cannot use skills. The platform docs said the opposite. The cause was the allowlists, recorded as if it were a rule.
3. **Nine of thirteen skills were manual-only.** They worked as slash commands for the user, not as something an agent can call. Only four skills were auto-discoverable.
4. **Skill use was invisible.** The event log recorded agent start and stop only. In 557 saved transcripts (author-reported, 2026-11), zero calls to the author's own skills could be found. The one measured test showed the skill made no difference over a no-skill baseline.
5. **Handoff blocks were mostly ignored.** The required block appeared in 58 of 1,021 stops (5.7 percent; author-reported, 2026-11). The block lived in one shared file, and most agent files did not carry it.
6. **Two skill files were empty.** CI failed on them, and they appeared in the listing with no description.

### The architect agent's own file

The audit also reviewed the maintainer agent itself:

- Its description said what it was, not when to use it.
- It held edit and shell tools in every mode. "Review mode is read-only" was a sentence, not a tool setting, so an audit of its own work was a self-grade.
- Its delegation to the reviewer could not work under the platform's nesting limit, and the text did not say to hand off instead.
- The handoff block was not in its body.

These became the design rules in this template: the Reviewer is read-only by tools and sync enforces it; the Architect returns a review packet instead of grading itself; every agent file carries the handoff block; descriptions say when to use the agent.

### Ranked changes, with approval notes

The audit ranked ten changes by effort, risk and who must approve. Examples: name the preloaded skill at the step where it applies; add a hook that logs skill calls; delete or fill empty skill files; move a reviewer's per-domain checklists into files read on demand; run with-versus-without tests on each skill. None changed anything without approval. Edits to settings, hooks and rule files needed the owner.

## What to take from it

| Practice | Why |
|---|---|
| Audit mechanical things by script | Most findings were counts and greps. Structure checks belong in CI |
| Measure use, not presence | A skill that exists is not a skill that is used |
| Write the evidence next to each finding | File, count or command output |
| Separate producer and verifier by tools | Prose rules lose to convenience |
| Log the mistake, then promote the rule | The correction log feeds agent files |
| Test with and without a skill | Value is not assumed |

## Limits

One system, one author, mostly self-reported agent behaviour. Counts come from the author's logs and are not independently verified. Platform behaviour changes; re-check before relying on any claim above.
