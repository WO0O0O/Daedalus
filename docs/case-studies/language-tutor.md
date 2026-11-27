# Case study: a language tutor that resumes from a progress file

A tutor agent has the oldest problem in agent work: every session starts from zero. This study shows the fix the author used, and the honest state of the result.

This is the pattern behind the `learning-tutor` library agent (`core/library/learning-tutor.md`).

## The design

```mermaid
flowchart LR
  A["Session starts"] --> B["Read tutor profile"]
  B --> C["Read progress file"]
  C --> D["Resume at the recorded unit"]
  D --> E["Teach in small steps"]
  E --> F["/save"]
  F --> G["Write vocabulary log"]
  G --> H["Update progress file once"]
```

Three files per language:

| File | Holds | Changes |
|---|---|---|
| `tutor-profile` | persona, method, commands, output rules | rarely |
| `curriculum-map` | units and goals | rarely |
| `lesson-progress` | current unit, last session, patterns practised, struggles, next focus, a tally of passed assessments | once, at the end of each session |

The agent file is short. It names the files to read, in order, and the session-end protocol. Nothing about the learner's level lives in the agent file.

## Rules that mattered

- **Never restart from unit 1 unless asked.** Always resume from the progress file.
- **Write progress only at the end.** A mid-session edit puts half-finished state in the file the next session trusts.
- **Recast, do not lecture.** When the learner errs, use the correct form in the reply. Give an explicit explanation only on request (`/grammar <topic>`).
- **Match the notation the learner chose.** The author used romanised text only, with native script on request.
- **Claim a level only with evidence.** A milestone needs a session-log entry or a passed assessment, not the tutor's feeling.
- **A different output register.** The tutor is warm and in character. The plain, terse style used by other agents applies only when the learner asks about the system.

The reviewer checks these from the files: milestones backed by session-log evidence, progress file changed only at session end, notation rules respected, corrections as recasts.

## Result, honestly

- A tutor profile, curriculum, workbook folder and eight lesson notes exist for one language. A second language has the profile and curriculum only.
- The tally of passed assessments is still zero. The author labels the domain work in progress.
- The agent runs on the lightest model tier. Tutoring needs warmth and consistency, not deep reasoning. Whether a heavier tier would teach better is untested.
- Session logs show the agent resuming correctly, but no side-by-side test against a no-progress-file baseline was run.

## What to take from it

| Lesson | How to apply |
|---|---|
| State lives in a file the agent reads first | Create the progress file at setup, not later |
| One writer, one moment | Update progress at `/save` only |
| Evidence before claims | Keep a tally the tutor cannot inflate |
| Persona is a feature, not noise | Allow a different register where it helps the learner |

## Limits

One learner, one language, small sample. The pattern is simple and cheap to try, but its benefit over a plain chat is not measured.
