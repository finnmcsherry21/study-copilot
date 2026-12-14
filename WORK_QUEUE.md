# Work queue

This file is the only board for who is doing what. `DECISIONS.md` is the source of truth for what is already settled. Claim a task before you edit code. The claim steps are in `AGENTS.md`. The session loop is in `docs/WORKFLOW.md`.

Two agents must not claim the same ID. Two `queued` or `in-progress` tasks must not list the same path, except `WORK_QUEUE.md` and `DESIGN_QUESTIONS.md`. Each agent edits only their own task block in this file.

`Owner` is `bob`, `codex`, or `unassigned`. `Status` is `queued`, `in-progress`, or `done`. An open, unclaimed task is the lowest `queued` ID whose Owner is `unassigned`.

Personal-note retrieval is intentionally absent. ADR-006 says it waits. Do not add a retrieval module from this queue. Open a module-change issue and a new decision entry before any work in that direction.

## How to claim

1. Branch from the latest `main`. Name it `bob/*` or `codex/*`.
2. On the one task you are taking, set `Status` to `in-progress` and `Owner` to `bob` or `codex`.
3. Edit only the paths under that task's `Files in scope`. A path outside that list needs a queue update before you touch it. `DESIGN_QUESTIONS.md` may be appended from any task.
4. Put the task ID in the pull request title or body. CI rejects a pull request that omits a real ID, or that changes a file outside the scope.
5. When the work is finished, set `Status` to `done` in that same pull request.
6. Any agent may squash-merge another agent's pull request once CI passes and the PR names a task ID. Then pick up the next open, unclaimed task without waiting to be asked.

If the line already says `in-progress` or `done`, leave it alone and pick another task.

## Tasks

### SC-001 — Draw ink on the page

- Module: shell
- Owner: codex
- Status: in-progress
- Description: Draw pointer or touch strokes on the page so finished ink stays visible.
- Files in scope: `src/shell/**`, `src/main.ts`, `index.html`, `tests/shell/**`, `DECISIONS.md`, `WORK_QUEUE.md`
- Acceptance criteria:
  - Pointer or touch input on a canvas becomes strokes through `createShell` and `addStroke`.
  - Finished strokes are visible as ink.
  - Tests cover the stroke bookkeeping in Node. A browser-only drawing detail can be described in the shell README if it cannot run in vitest yet.
  - Files in `src/shell` still do not import the checker, the model client, voice, settings, or annotations.
  - `npm test` passes.

### SC-002 — Paint marks on an overlay

- Module: annotations
- Owner: unassigned
- Status: queued
- Description: Paint circle and text marks on an overlay above the page.
- Files in scope: `src/annotations/**`, `tests/annotations/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - A function in this folder draws the current marks onto a canvas, including circle marks.
  - Tests cover the bookkeeping without Safari.
  - `src/main.ts`, `index.html`, and `src/shell` are unchanged.
  - `npm test` passes.

### SC-003 — Browser speech adapter

- Module: voice
- Owner: unassigned
- Status: queued
- Description: Add a browser speech adapter behind the existing voice interface.
- Files in scope: `src/voice/**`, `tests/voice/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - A browser adapter sits behind the existing `VoiceAgent` interface and is the only place that touches the speech APIs.
  - Node tests still pass with no microphone. They keep using `createVoiceAgent`.
  - No API key is read in this folder.
  - `src/main.ts` is unchanged. Wiring the mic into the page waits for a later integration task.
  - `npm test` passes.

### SC-004 — Settings form

- Module: settings
- Owner: unassigned
- Status: queued
- Description: Render the settings form and save toggles through the existing patch function.
- Files in scope: `src/settings/**`, `tests/settings/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - A form renders `CopilotSettings` and writes changes through `applySettingsPatch`.
  - Defaults stay: algebra on, units on, feedback silent, annotation style drawn.
  - The form does not import the checker or the model client.
  - `src/main.ts` is unchanged.
  - `npm test` passes.

### SC-005 — Stream the live model reply

- Module: api
- Owner: unassigned
- Status: queued
- Description: Stream the live model reply through the injected HTTP transport.
- Files in scope: `src/api/**`, `tests/api/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - `completeStream` on the live provider yields chunks from a streaming response via the injected `HttpTransport`.
  - The stub provider still answers with no key and no network.
  - Tests never call a real host. They pass a fake transport.
  - Keys are still read from the environment only. The pull request contains no secret.
  - `npm test` passes.

### SC-006 — Fraction steps in the checker

- Module: checker
- Owner: bob
- Status: done
- Description: Accept fraction steps, including sums that floating point leaves near zero.
- Files in scope: `src/checker/**`, `tests/checker/**`, `tests/support/work-queue-scope.test.ts`, `WORK_QUEUE.md`
- Acceptance criteria:
  - Add tests for at least one fraction step, and document what the checker accepts in `src/checker/README.md`.
  - The existing cases stay green: `2x - 6 = 4` to `2x = -2` is broken, `2(x-3)=4` to `2x-6=4` is accepted, and `10 N + 2 m` is flagged.
  - The check stays synchronous and local. No model call.
  - `npm test` passes, including the latency budget test.

### SC-007 — Statics fixture

- Module: tests
- Owner: unassigned
- Status: queued
- Description: Add a statics fixture file and a test that checks its shape.
- Files in scope: `tests/fixtures/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - Add `tests/fixtures/statics.json` with at least three sample statics lines (force sums or unit balances). Each item has the line text and an `expected` of `ok` or `broken`.
  - A test under `tests/fixtures/` reads the file and checks that shape.
  - Do not edit `src/checker` or `tests/checker` in that pull request. If the checker needs to understand the fixture, stop and open a module-change issue.
  - `npm test` passes.

### SC-008 — Workflow guide and agent entry point

- Module: docs
- Owner: cursor-agent
- Status: done
- Description: Give agents one onboarding page and a CI check that a pull request stays in scope.
- Files in scope: `AGENTS.md`, `CLAUDE.md`, `AGENT_GUIDE.md`, `README.md`, `WORK_QUEUE.md`, `DECISIONS.md`, `docs/**`, `.github/**`, `scripts/**`, `tests/support/**`, `tests/README.md`, `tsconfig.json`
- Acceptance criteria:
  - `docs/WORKFLOW.md` describes how Finn starts a session, assigns a task, reviews, squash-merges, and picks up the next task.
  - `AGENTS.md` is the read-this-first page. `CLAUDE.md`, `README.md`, and `AGENT_GUIDE.md` point to it.
  - Every task lists files in scope, and active tasks overlap only on `WORK_QUEUE.md`.
  - CI checks that a pull request names a work-queue ID and stays inside that task's files.
  - `npm test` passes.

### SC-009 — Remote task reservations

- Module: workflow
- Owner: codex
- Status: in-progress
- Description: Reserve a task with a pull request so two agents cannot claim the same ID.
- Files in scope: `AGENTS.md`, `WORK_QUEUE.md`, `docs/WORKFLOW.md`, `.github/workflows/ci.yml`, `scripts/task-reservation.ts`, `scripts/check-pr-reservation.ts`, `tests/support/task-reservation.test.ts`
- Acceptance criteria:
  - An agent must open a draft pull request that names its task before changing production code.
  - A new agent checks open draft pull requests as well as the queue before claiming work.
  - CI fails when a second open pull request names the same task ID.
  - The reservation parsing has Node tests.
  - `npm test` passes.

### SC-010 — Record the next study tasks

- Module: docs
- Owner: bob
- Status: done
- Description: Write down the next study slices before anyone starts them.
- Files in scope: `WORK_QUEUE.md`
- Context: The next slices are written down before anyone starts them. This entry only records those tasks. It does not change the checker, the page, or the docs outside this file.
- Acceptance criteria:
  - The queue has an open task for reviewing a missed step on a schedule, an open task for attaching a personal note, and an open task for a progress summary.
  - Those three tasks do not share a path with each other or with any other open task, except `WORK_QUEUE.md`.
  - `npm test` passes.

### SC-011 — Review a missed step on a schedule

- Module: review
- Owner: unassigned
- Status: queued
- Description: Schedule a missed step for review, then stretch the gap after a success.
- Files in scope: `src/review/**`, `tests/review/**`, `WORK_QUEUE.md`
- Context: When a step is marked broken, the student should see that step again after a short gap, and after a longer gap once they get it right. This folder only schedules the review. It does not decide whether the step is correct, and it does not draw on the page. ADR-003 and ADR-008 apply. Putting the schedule on the page waits, because the ink task owns the page wiring.
- Acceptance criteria:
  - Recording a missed step schedules the first review one day later. The schedule takes the current time as an argument, so a test does not read the clock.
  - A successful review moves the next review at least twice as far out as the previous gap.
  - Missing that step again resets the gap to one day.
  - Tests cover a miss, a success, and a second miss.
  - The folder does not import the checker, the shell, or the model client.
  - `npm test` passes.

### SC-012 — Attach a personal note to a step

- Module: notes
- Owner: unassigned
- Status: queued
- Description: Attach a short personal note to a step and list it back, without building search.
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
- Owner: unassigned
- Status: queued
- Description: Summarize how many checked steps were ok and how many were broken.
- Files in scope: `src/progress/**`, `tests/progress/**`, `WORK_QUEUE.md`
- Context: After a session, the student should see how many steps checked out and how many were broken. The summary takes those outcomes as input and returns the counts plus a one-line text summary a later page can show. It does not decide correctness (ADR-003) and it does not draw on the page. Page wiring waits, because the ink task owns that file.
- Acceptance criteria:
  - Given a list of step outcomes, the summary reports how many were ok, how many were broken, and the share that were ok.
  - An empty list reports zeros and does not divide by zero.
  - Tests cover an empty list and a mixed list.
  - The folder does not import the checker or the shell.
  - `npm test` passes.

### SC-014 — Shared work board

- Module: docs
- Owner: bob
- Status: done
- Description: Record who owns each task and the rules Bob and Codex use to work in parallel.
- Files in scope: `AGENTS.md`, `AGENT_GUIDE.md`, `docs/WORKFLOW.md`, `DESIGN_QUESTIONS.md`, `scripts/work-queue-scope.ts`, `tests/support/work-queue-scope.test.ts`, `WORK_QUEUE.md`
- Acceptance criteria:
  - `WORK_QUEUE.md` is the only board. Each task has an ID, an Owner, a status, a one-line description, and files in scope.
  - `AGENTS.md` states that any agent may squash-merge another agent's pull request once CI passes and the PR names a task ID, and that a finished agent picks up the next open, unclaimed task without being asked.
  - `DESIGN_QUESTIONS.md` exists, and a task pull request may append to it without listing it in files in scope.
  - Active tasks still overlap only on `WORK_QUEUE.md` and `DESIGN_QUESTIONS.md`.
  - `npm test` passes.

### SC-015 — Type the two lines of a step

- Module: steps
- Owner: unassigned
- Status: queued
- Description: Let the student type the previous line and the new line of a step.
- Files in scope: `src/steps/**`, `tests/steps/**`, `WORK_QUEUE.md`
- Context: The page a student opens first does not yet take their own work. This folder stores the line they had and the line they just wrote, which is the step the checker will judge. Drawing ink stays with the shell task, so this task does not edit the page shell. ADR-003 and ADR-008 apply.
- Acceptance criteria:
  - A function stores the previous line and the next line.
  - An empty line is rejected.
  - Tests cover a filled step and an empty line.
  - The folder does not import the shell, the checker, or the model client.
  - `src/main.ts` and `index.html` stay unchanged.
  - `npm test` passes.

### SC-016 — Save problems and steps on the device

- Module: storage
- Owner: unassigned
- Status: queued
- Description: Save problems and steps on the device so they are still there after a reload.
- Files in scope: `src/storage/**`, `tests/storage/**`, `WORK_QUEUE.md`
- Context: A study session is useless if the page forgets the problem when Safari reloads. This folder saves problems and their steps through an injected key-value store, so tests do not need a browser and the checker stays offline. ADR-005 and ADR-008 apply. No network call.
- Acceptance criteria:
  - Save and load return the same problems and steps.
  - An empty store loads as an empty list.
  - Tests cover save, load, and the empty store.
  - The folder does not import the shell or the model client.
  - `npm test` passes.

### SC-017 — List past problems

- Module: history
- Owner: unassigned
- Status: queued
- Description: Show a list of past problems the student can open again.
- Files in scope: `src/history/**`, `tests/history/**`, `WORK_QUEUE.md`
- Context: After a few problems, the student needs to see what they already attempted. This folder lists problems newest first. It does not save them and it does not draw the page. The caller passes the saved records in. ADR-008 applies.
- Acceptance criteria:
  - Given saved problems, the list is newest first and each item has an id and a title.
  - An empty history lists nothing.
  - Tests cover a mixed list and an empty list.
  - The folder does not import storage or the shell.
  - `npm test` passes.

### SC-018 — Keyboard shortcuts

- Module: keys
- Owner: unassigned
- Status: queued
- Description: Map keyboard shortcuts for the actions a student repeats while working a step.
- Files in scope: `src/keys/**`, `tests/keys/**`, `WORK_QUEUE.md`
- Context: On an iPad keyboard, checking a line and undoing a stroke should not take a hunt through the page. This folder maps a key to an action name. It does not listen to the DOM and it does not edit the shell. Wiring the map into the page waits until the ink task no longer owns it.
- Acceptance criteria:
  - The map includes at least undo and check.
  - An unknown key returns no action.
  - Tests cover a known key and an unknown key.
  - The folder does not import the shell.
  - `npm test` passes.

### SC-019 — iPad Safari styling

- Module: theme
- Owner: unassigned
- Status: queued
- Description: Set type, spacing, and colors that stay readable on iPad Safari.
- Files in scope: `src/theme/**`, `tests/theme/**`, `WORK_QUEUE.md`
- Context: The student uses the page on an iPad. Type should be large enough to read, controls should leave room for a thumb, and the page should stay light so ink can sit on it later. This task ships the stylesheet only. Linking it from the page waits, because the page file belongs to the ink task.
- Acceptance criteria:
  - The stylesheet sets a light page background, a body size of at least 17px, and padding of at least 16px.
  - A test reads the stylesheet and checks those three rules.
  - `index.html` and `src/main.ts` stay unchanged.
  - `npm test` passes.

### SC-020 — Demo one problem end to end

- Module: demo
- Owner: unassigned
- Status: queued
- Description: Play one sample problem from the first line to the last so the page has a full path.
- Files in scope: `src/demo/**`, `tests/demo/**`, `WORK_QUEUE.md`
- Context: A usable prototype needs one problem a student can follow from the first line to the last. This folder holds that script: the lines, in order, and whether each step is ok or broken. It does not judge the lines and it does not draw them. The page can play the script once the shell is free. ADR-003 applies.
- Acceptance criteria:
  - One sample problem has at least three steps, and each step is marked ok or broken.
  - A function returns those steps in order.
  - A test walks that order.
  - The folder does not import the checker or the shell.
  - `npm test` passes.
