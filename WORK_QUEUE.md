# Work queue

This file is the source of truth for who is doing what. `DECISIONS.md` is the source of truth for what is already settled. Claim a task before you edit code. The claim steps are in `AGENTS.md`. Finn's session loop is in `docs/WORKFLOW.md`.

Two agents must not claim the same ID. Two `open` or `claimed` tasks must not list the same path, except `WORK_QUEUE.md`. Each agent edits only their own task block in this file.

Personal-note retrieval is intentionally absent. ADR-006 says it waits. Do not add a retrieval module from this queue. Open a module-change issue and a new decision entry before any work in that direction.

## How to claim

1. Branch from the latest `main`.
2. On the one task you are taking, set `Status` to `claimed` and `Claimed-by` to your name or login.
3. Edit only the paths under that task's `Files in scope`. A path outside that list needs an issue or a queue update before you touch it.
4. Put the task ID in the pull request title or body. CI rejects a pull request that omits a real ID, or that changes a file outside the scope.
5. When the work is finished, set `Status` to `done` in that same pull request.

If the line already says `claimed` or `done`, leave it alone and pick another task.

## Tasks

### SC-001 — Draw ink on the page

- Module: shell
- Status: open
- Claimed-by: (none)
- Files in scope: `src/shell/**`, `src/main.ts`, `index.html`, `tests/shell/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - Pointer or touch input on a canvas becomes strokes through `createShell` and `addStroke`.
  - Finished strokes are visible as ink.
  - Tests cover the stroke bookkeeping in Node. A browser-only drawing detail can be described in the shell README if it cannot run in vitest yet.
  - Files in `src/shell` still do not import the checker, the model client, voice, settings, or annotations.
  - `npm test` passes.

### SC-002 — Paint marks on an overlay

- Module: annotations
- Status: open
- Claimed-by: (none)
- Files in scope: `src/annotations/**`, `tests/annotations/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - A function in this folder draws the current marks onto a canvas, including circle marks.
  - Tests cover the bookkeeping without Safari.
  - `src/main.ts`, `index.html`, and `src/shell` are unchanged.
  - `npm test` passes.

### SC-003 — Browser speech adapter

- Module: voice
- Status: open
- Claimed-by: (none)
- Files in scope: `src/voice/**`, `tests/voice/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - A browser adapter sits behind the existing `VoiceAgent` interface and is the only place that touches the speech APIs.
  - Node tests still pass with no microphone. They keep using `createVoiceAgent`.
  - No API key is read in this folder.
  - `src/main.ts` is unchanged. Wiring the mic into the page waits for a later integration task.
  - `npm test` passes.

### SC-004 — Settings form

- Module: settings
- Status: open
- Claimed-by: (none)
- Files in scope: `src/settings/**`, `tests/settings/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - A form renders `CopilotSettings` and writes changes through `applySettingsPatch`.
  - Defaults stay: algebra on, units on, feedback silent, annotation style drawn.
  - The form does not import the checker or the model client.
  - `src/main.ts` is unchanged.
  - `npm test` passes.

### SC-005 — Stream the live model reply

- Module: api
- Status: open
- Claimed-by: (none)
- Files in scope: `src/api/**`, `tests/api/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - `completeStream` on the live provider yields chunks from a streaming response via the injected `HttpTransport`.
  - The stub provider still answers with no key and no network.
  - Tests never call a real host. They pass a fake transport.
  - Keys are still read from the environment only. The pull request contains no secret.
  - `npm test` passes.

### SC-006 — Fraction steps in the checker

- Module: checker
- Status: open
- Claimed-by: (none)
- Files in scope: `src/checker/**`, `tests/checker/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - Add tests for at least one fraction step, and document what the checker accepts in `src/checker/README.md`.
  - The existing cases stay green: `2x - 6 = 4` to `2x = -2` is broken, `2(x-3)=4` to `2x-6=4` is accepted, and `10 N + 2 m` is flagged.
  - The check stays synchronous and local. No model call.
  - `npm test` passes, including the latency budget test.

### SC-007 — Statics fixture

- Module: tests
- Status: open
- Claimed-by: (none)
- Files in scope: `tests/fixtures/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - Add `tests/fixtures/statics.json` with at least three sample statics lines (force sums or unit balances). Each item has the line text and an `expected` of `ok` or `broken`.
  - A test under `tests/fixtures/` reads the file and checks that shape.
  - Do not edit `src/checker` or `tests/checker` in that pull request. If the checker needs to understand the fixture, stop and open a module-change issue.
  - `npm test` passes.

### SC-008 — Workflow guide and agent entry point

- Module: docs
- Status: done
- Claimed-by: cursor-agent
- Files in scope: `AGENTS.md`, `CLAUDE.md`, `AGENT_GUIDE.md`, `README.md`, `WORK_QUEUE.md`, `DECISIONS.md`, `docs/**`, `.github/**`, `scripts/**`, `tests/support/**`, `tests/README.md`, `tsconfig.json`
- Acceptance criteria:
  - `docs/WORKFLOW.md` describes how Finn starts a session, assigns a task, reviews, squash-merges, and picks up the next task.
  - `AGENTS.md` is the read-this-first page. `CLAUDE.md`, `README.md`, and `AGENT_GUIDE.md` point to it.
  - Every task lists files in scope, and active tasks overlap only on `WORK_QUEUE.md`.
  - CI checks that a pull request names a work-queue ID and stays inside that task's files.
  - `npm test` passes.

### SC-010 — Record the next study tasks

- Module: docs
- Status: done
- Claimed-by: bob
- Files in scope: `WORK_QUEUE.md`
- Context: The next slices are written down before anyone starts them. This entry only records those tasks. It does not change the checker, the page, or the docs outside this file.
- Acceptance criteria:
  - The queue has an open task for reviewing a missed step on a schedule, an open task for attaching a personal note, and an open task for a progress summary.
  - Those three tasks do not share a path with each other or with any other open task, except `WORK_QUEUE.md`.
  - `npm test` passes.

### SC-011 — Review a missed step on a schedule

- Module: review
- Status: open
- Claimed-by: (none)
- Files in scope: `src/review/**`, `tests/review/**`, `WORK_QUEUE.md`
- Context: When a step is marked broken, the student should see that step again after a short gap, and after a longer gap once they get it right. This folder only schedules the review. It does not decide whether the step is correct, and it does not draw on the page. ADR-003 and ADR-008 apply. Putting the schedule on the page waits, because the page wiring is already claimed with the ink task.
- Acceptance criteria:
  - Recording a missed step schedules the first review one day later. The schedule takes the current time as an argument, so a test does not read the clock.
  - A successful review moves the next review at least twice as far out as the previous gap.
  - Missing that step again resets the gap to one day.
  - Tests cover a miss, a success, and a second miss.
  - The folder does not import the checker, the shell, or the model client.
  - `npm test` passes.

### SC-012 — Attach a personal note to a step

- Module: notes
- Status: open
- Claimed-by: (none)
- Files in scope: `src/notes/**`, `tests/notes/**`, `WORK_QUEUE.md`
- Context: A student should be able to attach a short note to a step so they can read it back later. ADR-006 says search over old notes is retrieval and it waits: this task stores and lists the notes the student attaches. It does not add embeddings, a vector index, or a search call, and it does not call the model. Open a module-change issue and a new decision entry before any work in that direction. ADR-008 keeps this folder from importing the checker, the shell, or the model client.
- Acceptance criteria:
  - A function stores a note against a step id and lists the notes for that step, newest first.
  - An empty note is rejected.
  - Tests cover attach, list, and the empty note.
  - The folder does not import another module and does not add a retrieval index.
  - `npm test` passes.

### SC-013 — Summarize checked steps

- Module: progress
- Status: open
- Claimed-by: (none)
- Files in scope: `src/progress/**`, `tests/progress/**`, `WORK_QUEUE.md`
- Context: After a session, the student should see how many steps checked out and how many were broken. The summary takes those outcomes as input and returns the counts plus a one-line text summary a later page can show. It does not decide correctness (ADR-003) and it does not draw on the page. Page wiring waits, because that file is already claimed with the ink task.
- Acceptance criteria:
  - Given a list of step outcomes, the summary reports how many were ok, how many were broken, and the share that were ok.
  - An empty list reports zeros and does not divide by zero.
  - Tests cover an empty list and a mixed list.
  - The folder does not import the checker or the shell.
  - `npm test` passes.
