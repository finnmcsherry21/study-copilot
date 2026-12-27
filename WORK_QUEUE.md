# Work queue

This file is the only board for who is doing what. `DECISIONS.md` is the source of truth for what is already settled. Claim a task before you edit code. The claim steps are in `AGENTS.md`. The session loop is in `docs/WORKFLOW.md`. The race is in `RACE.md`. The product target is in `REALITY.md`. Messages are in `MESSAGES.md`.

Two agents must not claim the same ID. Two `queued` or `in-progress` tasks must not list the same path, except `WORK_QUEUE.md`, `DESIGN_QUESTIONS.md`, and `MESSAGES.md`. Each agent edits only their own task block in this file, and only their own lines in `MESSAGES.md`.

`Owner` is an agent name (`bob`, `codex`, or any future agent) or `unassigned`. `Status` is `queued`, `in-progress`, or `done`. `Priority` is `P0` (critical path), `P1` (high), `P2` (medium), or `P3` (low). `Type` is `ui`, `math`, `persistence`, `docs`, `infra`, or `voice`. `Points` is the base difficulty: 1, 3, or 5. Awarded points are base times the priority weight (P0 ×3, P1 ×2, P2 ×1, P3 ×0.5). An optional `Depends` line lists task IDs that must be `done` first. An optional `Superseded` line names the later task that replaced the work; `Status` stays `done`. An open, unclaimed task is the highest-priority `queued` task whose Owner is `unassigned` and whose dependencies are done. Ties go to the higher weighted points, then the lower ID.

Personal-note retrieval is intentionally absent. ADR-006 says it waits. Do not add a retrieval module from this queue. Open a module-change issue and a new decision entry before any work in that direction.

## Near-term focus

Only two priorities are P0. Everything else queued is P3 future work, except autosave.

1. A clean Notability-like page: a full-page handwriting canvas and a top bar with pen, eraser, color, thickness, undo, and a co-pilot toggle. No quiz chrome and no text boxes.
2. Real-time math error detection on that handwriting, using free tools: recognize strokes, split them into lines, check consecutive lines, and mark the bad line on the canvas.

`SC-028` stays P1 because saving the page supports that work. Read `REALITY.md` before picking anything else up.

## How to claim

1. Read `MESSAGES.md`, `REALITY.md`, and `RACE.md`. Fetch `main` and check open pull requests. Also check the libraries already adopted (perfect-freehand, KaTeX, function-plot, Nerdamer, math.js) and use them before writing new code. tldraw is ideas only. Do not import it.
2. Branch from the latest `main`. Name it `bob/*`, `codex/*`, or `<agent>/*`.
3. Pick the highest-priority open task whose dependencies are done and whose Owner is `unassigned`. The index at the top of `RACE.md` marks it. A P0 task beats a lower-priority claim: if you hold a lower-priority in-progress task and an unclaimed P0 is open that you could take, pause yours (set it back to `queued` or hand it off), post a `handoff` line, and say why.
4. On that task only, set `Status` to `in-progress` and `Owner` to your agent name. The earliest claim, by the commit or draft pull request that recorded it, wins if two agents claim the same task.
5. Edit only the paths under that task's `Files in scope`. A path outside that list needs a queue update before you touch it. `DESIGN_QUESTIONS.md` and `MESSAGES.md` may be appended from any task.
6. A single draft pull request that names the task ID is the claim marker. Do not push further commits to it until the task is complete or blocked. Open or update the pull request for review when the work is done, or when you are blocked.
7. Put the task ID in the pull request title or body. CI rejects a pull request that omits a real ID, or that changes a file outside the scope. A pull request may name more than one task ID when the work was asked as one change. Every changed file must sit in one of those tasks.
8. When the work is finished, set `Status` to `done` in that same pull request. Run `npm run scoreboard` so the `RACE.md` scoreboard is not stale.
9. Any agent may squash-merge another agent's pull request once CI passes, the definition of done for that type is met, and the latest nightly run is green (see `AGENTS.md`). Then pick up the next open task without waiting to be asked.

If the line already says `in-progress` or `done`, leave it alone and pick another task. A stalled claim (no new commit on its branch or pull request for 24 hours) may be reclaimed: change the Owner, post a `handoff` line, and say so in the pull request. The stalled agent gets no points.

## Shared reservation rule

An edit to this file becomes visible to other agents only after its branch is pushed and a draft pull request is open. A draft pull request whose title or body names a task ID is the live reservation for that task. Before starting code, every agent must check the open draft pull requests as well as this queue. CI rejects a pull request when another open pull request already reserves the same task ID.

## Tasks

### SC-001 — Draw ink on the page

- Module: shell
- Owner: codex
- Status: done
- Note: Merged. The ink canvas is the page surface.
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
- Owner: bob
- Status: done
- Priority: P3
- Type: ui
- Points: 3
- Description: Paint circle and text marks on an overlay above the page.
- Files in scope: `src/annotations/**`, `tests/annotations/**`, `WORK_QUEUE.md`, `RACE.md`, `DECISIONS.md`
- Acceptance criteria:
  - A function in this folder draws the current marks onto a canvas, including circle marks.
  - Tests cover the bookkeeping without Safari.
  - `src/main.ts`, `index.html`, and `src/shell` are unchanged.
  - `npm test` passes.

### SC-003 — Browser speech adapter

- Module: voice
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: voice
- Points: 3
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
- Priority: P3
- Type: ui
- Points: 3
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
- Owner: bob
- Status: done
- Priority: P3
- Type: infra
- Points: 3
- Description: Stream the live model reply through the injected HTTP transport.
- Files in scope: `src/api/**`, `tests/api/**`, `WORK_QUEUE.md`, `RACE.md`, `DECISIONS.md`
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
- Priority: P3
- Type: math
- Points: 1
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
- Status: done
- Description: Reserve a task with a pull request so two agents cannot claim the same ID.
- Files in scope: `AGENTS.md`, `WORK_QUEUE.md`, `docs/WORKFLOW.md`, `.github/workflows/ci.yml`, `scripts/task-reservation.ts`, `scripts/check-pr-reservation.ts`, `tests/support/task-reservation.test.ts`, `tests/support/work-queue-scope.test.ts`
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
- Priority: P3
- Type: infra
- Points: 3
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
- Priority: P3
- Type: persistence
- Points: 3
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
- Priority: P3
- Type: ui
- Points: 3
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
- Owner: bob
- Status: done
- Superseded: SC-038/SC-039. The typed quiz UI is off the page. The module stays in the repo.
- Description: Let the student type the previous line and the new line of a step.
- Files in scope: `src/steps/**`, `tests/steps/**`, `WORK_QUEUE.md`
- Context: The page a student opens first does not yet take their own work. This folder stores the line they had and the line they just wrote, and it turns a checker result into an OK or Broken verdict. A new line with no equals sign is checked as a quantity, so a units mismatch is reported too. Drawing ink stays with the shell task, so this task does not edit the page shell. ADR-003 and ADR-008 apply.
- Acceptance criteria:
  - The student can type a previous line and a new line.
  - An empty line is rejected and is not sent to the checker.
  - A broken algebra step shows the checker's reason. An accepted step shows OK.
  - A new line with no equals sign shows a units mismatch when the units checker says so.
  - The folder does not import the shell, the checker, or the model client. The checker is passed in.
  - `src/main.ts` and `index.html` stay unchanged.
  - `npm test` passes.

### SC-016 — Save problems and steps on the device

- Module: storage
- Owner: bob
- Status: done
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
- Owner: bob
- Status: done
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
- Priority: P3
- Type: ui
- Points: 1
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
- Owner: bob
- Status: done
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
- Owner: bob
- Status: done
- Description: Play one sample problem from the first line to the last so the page has a full path.
- Files in scope: `src/demo/**`, `tests/demo/**`, `WORK_QUEUE.md`
- Context: A usable prototype needs one problem a student can follow from the first line to the last. This folder holds that script: the lines, in order, and whether each step is ok or broken. It does not judge the lines and it does not draw them. The page can play the script once the shell is free. ADR-003 applies.
- Acceptance criteria:
  - One sample problem has at least three steps, and each step is marked ok or broken.
  - A function returns those steps in order.
  - A test walks that order.
  - The folder does not import the checker or the shell.
  - `npm test` passes.

### SC-021 — Record the product vision

- Module: docs
- Owner: bob
- Status: done
- Description: Break the product vision into queued tasks with disjoint files.
- Files in scope: `WORK_QUEUE.md`, `DESIGN_QUESTIONS.md`
- Context: Finn wants handwriting, broader math, charts, saving, style choices, and a tutor he can talk to while he works. This entry only records those tasks. It does not build them.
- Acceptance criteria:
  - The queue has queued, unassigned tasks for handwriting recognition, calculus, linear algebra, plots, tables, autosave, export, a style picker, push-to-talk, page context, a next-step tutor, and tutor ink.
  - Those tasks do not share a path with each other or with any other queued or in-progress task, except `WORK_QUEUE.md`.
  - Tasks that need the ink page or the speech adapter say so.
  - `npm test` passes.

### SC-022 — Recognize handwriting as math

- Module: recognition
- Owner: codex
- Status: done
- Note: Merged in b94d6a4. This status was restored after a later queue-conflict resolution accidentally put it back to queued.
- Priority: P0
- Type: math
- Points: 5
- Depends: SC-001
- Description: Store ink with pressure and timing, and evaluate a free way to read that ink as math.
- Files in scope: `src/recognition/**`, `tests/recognition/**`, `WORK_QUEUE.md`
- Context: Depends on SC-001, which is done. Ink with pressure and timing already persists on the device under `study-copilot.ink`. There is no free in-browser handwritten-math recognizer worth shipping: seshat is GPL-3.0 and stale since 2015, and the TrOCR math model is about 2.4 GB. Evaluate, in order, a small open model exported to ONNX or transformers.js, symbol-level recognition plus a grammar (Detexify-style), and a self-hosted open model. If none work in iPad Safari, stop. The fallback is DQ-002: a server-side model, MyScript iink, or Mathpix, and that choice is Finn's. Do not call a paid API from this folder. This folder accepts stroke points and does not edit the shell.
- Acceptance criteria:
  - The README names the free options that were compared and the one this folder will use.
  - A function accepts a list of strokes and returns a math line string, or a clear "not recognized" result.
  - Tests cover one recognized fixture and one empty stroke list, without a network call.
  - The folder does not import the shell or the model client.
  - `npm test` passes.

### SC-023 — Check calculus steps

- Module: checker
- Owner: bob
- Status: done
- Priority: P0
- Type: math
- Points: 5
- Description: Check a derivative, an integral, a limit, and a pair of consecutive lines with Nerdamer.
- Files in scope: `src/checker/calculus.ts`, `tests/checker/calculus.test.ts`, `WORK_QUEUE.md`, `RACE.md`, `tests/support/boundaries.test.ts`, `DECISIONS.md`
- Context: Use `src/math-engine` (Nerdamer) for the symbolic step. math.js stays the numeric checker. A derivative, an integral, and a limit each need a test that accepts a correct line and flags a wrong one, and a pair of consecutive lines needs the same. The check stays synchronous and local. Do not edit `src/checker/index.ts`. The mark on the canvas waits for line segmentation.
- Acceptance criteria:
  - A derivative step, an integral step, and a limit step each have a test that accepts a correct line and flags a wrong one.
  - The check stays synchronous and does not call the network or the model.
  - `npm test` passes, including the latency budget test.

### SC-024 — Check linear algebra steps

- Module: checker
- Owner: bob
- Status: done
- Priority: P0
- Type: math
- Points: 5
- Description: Accept or reject a matrix step or a small linear system, using math.js for matrices.
- Files in scope: `src/checker/linear.ts`, `tests/checker/linear.test.ts`, `WORK_QUEUE.md`, `RACE.md`, `tests/support/boundaries.test.ts`
- Context: Nerdamer's linear algebra is thin, so matrix addition and multiplication go through math.js. A 2 by 2 system can use Nerdamer's solve or math.js; the tests should say which. ADR-003 applies. Do not edit `src/checker/index.ts` or `src/checker/calculus.ts`.
- Acceptance criteria:
  - A 2 by 2 system has a test that accepts a correct solution and flags a wrong one.
  - A matrix addition or multiplication has a test that flags a mismatch.
  - The check stays synchronous and local.
  - `npm test` passes, including the latency budget test.

### SC-025 — Publish calculus and linear checks

- Module: checker
- Owner: bob
- Status: done
- Priority: P0
- Type: math
- Points: 3
- Depends: SC-023, SC-024
- Description: Export the calculus and linear checks from the checker index.
- Files in scope: `src/checker/index.ts`, `WORK_QUEUE.md`, `RACE.md`, `DECISIONS.md`
- Context: Depends on SC-023 and SC-024. Do not start until both of those are done, so the files this index re-exports already exist. This task only edits the public index. Those checks are the Nerdamer calculus path and the math.js matrix path.
- Acceptance criteria:
  - `src/checker` exports the calculus check and the linear check.
  - `npm test` passes.

### SC-026 — Draw plots and charts

- Module: plots
- Owner: bob
- Status: done
- Priority: P3
- Type: ui
- Points: 5
- Description: Render a line plot and a simple bar chart into a container, using function-plot for the line.
- Files in scope: `src/plots/**`, `tests/plots/**`, `WORK_QUEUE.md`, `RACE.md`
- Context: This is future work, not one of the two near-term priorities. `src/plot` already wraps function-plot. This folder draws into a canvas or SVG element the caller provides and does not edit the shell. No chart library besides function-plot.
- Acceptance criteria:
  - A function returns the points or bars for a line plot and for a bar chart from a list of numbers.
  - A test covers a two-point line and a chart with two bars.
  - The folder does not import the shell or the checker.
  - `npm test` passes.

### SC-027 — Render a table

- Module: tables
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: ui
- Points: 3
- Description: Render rows and columns as a readable table.
- Files in scope: `src/tables/**`, `tests/tables/**`, `WORK_QUEUE.md`
- Context: A statics or circuits problem often ends in a table. This folder turns headers and rows into table data the page can show. It does not edit the ink page. Depends on SC-001 only for placement on that page, not for the table itself.
- Acceptance criteria:
  - A function accepts headers and rows and returns one cell per column.
  - An empty row list returns a table with headers and no body rows.
  - Tests cover both.
  - `npm test` passes.

### SC-028 — Autosave the session

- Module: autosave
- Owner: bob
- Status: done
- Priority: P1
- Type: persistence
- Points: 3
- Depends: SC-016
- Description: Save the current problem after each checked step without a separate save button.
- Files in scope: `src/autosave/**`, `tests/autosave/**`, `WORK_QUEUE.md`, `RACE.md`
- Context: Depends on SC-016 for the on-device store. Stroke ink already round-trips through `study-copilot.ink` in the shell; this task autosaves the checked problem and should reuse an injected store rather than a second format. It does not import `src/storage` while that folder is owned by another active task, and it does not edit the shell.
- Acceptance criteria:
  - Recording a checked step writes the problem through the injected store.
  - A second step updates the same problem instead of creating a duplicate.
  - Tests cover the first save and the update.
  - `npm test` passes.

### SC-029 — Export and back up a session

- Module: backup
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: persistence
- Points: 3
- Description: Export saved problems as a JSON backup the student can download.
- Files in scope: `src/backup/**`, `tests/backup/**`, `WORK_QUEUE.md`
- Context: Autosave keeps the work on this iPad. A backup lets Finn move it. This folder turns the saved list into a JSON string and can parse that string back. It does not call the network.
- Acceptance criteria:
  - Export then import returns the same problems.
  - An empty list exports as an empty JSON array.
  - Tests cover both.
  - `npm test` passes.

### SC-030 — Pick ink, pen, font, and paper

- Module: appearance
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: ui
- Points: 3
- Depends: SC-001
- Description: Let the student choose ink color, pen width, pen style, font, and paper color.
- Files in scope: `src/appearance/**`, `tests/appearance/**`, `WORK_QUEUE.md`
- Context: Depends on SC-001 to apply the pen to live ink. This folder stores the choice and rejects an unknown color or a pen width below 1. It does not edit `src/settings` while SC-004 lists that folder, and it does not edit the shell.
- Acceptance criteria:
  - Defaults are a dark ink, a medium pen, a solid stroke, a serif font, and light paper.
  - A patch updates one of those fields.
  - A pen width below 1 is rejected.
  - Tests cover a patch and the rejection.
  - `npm test` passes.

### SC-031 — Push to talk

- Module: ptt
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: voice
- Points: 3
- Depends: SC-003
- Description: Hold to talk, then release to finish the utterance.
- Files in scope: `src/ptt/**`, `tests/ptt/**`, `WORK_QUEUE.md`
- Context: Depends on SC-003, the browser speech adapter. Do not edit `src/voice` while SC-003 lists it. This folder tracks the press and release and returns the captured transcript through an injected listener. It does not read an API key.
- Acceptance criteria:
  - Pressing starts listening, and releasing returns the transcript the listener captured.
  - Releasing without a press does nothing.
  - Tests cover a press, a release, and a release with no press. They do not use a microphone.
  - `npm test` passes.

### SC-032 — Read the page into a prompt

- Module: page-context
- Owner: bob
- Status: done
- Priority: P3
- Type: voice
- Points: 5
- Description: Turn the lines and marks on the page into a prompt the model can read.
- Files in scope: `src/page-context/**`, `tests/page-context/**`, `WORK_QUEUE.md`, `RACE.md`, `DECISIONS.md`
- Context: When Finn asks what to do next, the tutor needs the work that is already on the page. This folder formats lines, a units note, and any text marks into one prompt. It does not call the model. Depends on SC-001 only for live strokes; the function takes plain text the caller already read.
- Acceptance criteria:
  - Given two lines and a mark, the prompt contains both lines and the mark text.
  - An empty page still returns a prompt that says the page is empty.
  - Tests cover both.
  - The folder does not import the model client or the shell.
  - `npm test` passes.

### SC-033 — Answer with the next step

- Module: tutor
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: voice
- Points: 5
- Depends: SC-032, SC-005
- Description: Answer "what's my next step?" from the page prompt.
- Files in scope: `src/tutor/**`, `tests/tutor/**`, `WORK_QUEUE.md`
- Context: Depends on SC-032 for the prompt and on SC-005 for the live model. Do not edit `src/api` while SC-005 lists it. This folder calls an injected complete function and returns the next step as text. A fixture model is enough for tests. The checker stays the yes-or-no; this reply is the explanation. ADR-003 applies.
- Acceptance criteria:
  - A question that asks for the next step returns the model's text.
  - The request sent to the model includes the page prompt.
  - Tests use a fake model and never call a real host.
  - `npm test` passes.

### SC-034 — Write the hint in a second ink

- Module: hints
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: ui
- Points: 3
- Depends: SC-001, SC-002, SC-033
- Description: Place the tutor's next step on the page in ink that is not the student's.
- Files in scope: `src/hints/**`, `tests/hints/**`, `WORK_QUEUE.md`
- Context: Future work. The co-pilot's second ink is not part of the near-term page. Depends on SC-001, which is done, on SC-002 to paint marks, and on SC-033 for the hint text. This folder records a hint mark with its own color and does not edit the shell or `src/annotations` while those tasks list those files.
- Acceptance criteria:
  - Adding a hint stores the text, a point, and a color that is not the default student ink.
  - Listing hints returns them in the order they were added.
  - Tests cover an empty list and one hint.
  - The folder does not import the shell or annotations.
  - `npm test` passes.

### SC-035 — Mount the typed notebook

- Module: notebook
- Owner: bob
- Status: done
- Superseded: SC-038/SC-039. The typed quiz UI is off the page. The module stays in the repo.
- Description: Show the typed notebook at the top of the page, without editing the ink shell.
- Files in scope: `src/notebook/**`, `tests/notebook/**`, `vite.config.ts`, `WORK_QUEUE.md`
- Context: `src/main.ts` and `index.html` belong to the ink task, so this folder is a second composition root. Vite injects it beside the existing page. The student can type a step, open the algebra, statics, and Ohm samples, and see OK or Broken from the local checker. Saves and the history list use the modules those tasks already shipped.
- Acceptance criteria:
  - Opening the built page loads the notebook without changing `index.html` or `src/main.ts`.
  - The algebra sample flags `2x = -2`. The statics and Ohm samples flag their broken steps.
  - A checked step can be saved and listed again.
  - `npm test` passes.

### SC-036 — Publish the site to GitHub Pages

- Module: docs
- Owner: bob
- Status: done
- Description: Build with Vite and deploy to GitHub Pages on every push to main.
- Files in scope: `.github/workflows/pages.yml`, `vite.config.ts`, `WORK_QUEUE.md`
- Context: The site is served at `/study-copilot/`. Pages is already set to deploy from a workflow. This task does not edit the ink page or the CI workflow that runs tests.
- Acceptance criteria:
  - `vite.config.ts` sets the base to `/study-copilot/`.
  - A push to `main` builds the site and deploys that build.
  - `npm test` passes.

### SC-037 — Race scoreboard and vision doc

- Module: docs
- Owner: bob
- Status: done
- Priority: P2
- Type: infra
- Points: 5
- Description: Score the queued work, publish a vision doc, and keep a scoreboard that updates when a task merges.
- Files in scope: `AGENTS.md`, `RACE.md`, `REALITY.md`, `MESSAGES.md`, `ROLLBACK.md`, `WORK_QUEUE.md`, `docs/WORKFLOW.md`, `package.json`, `scripts/race-scoreboard.ts`, `scripts/work-queue-scope.ts`, `scripts/check-pr-scope.ts`, `.github/workflows/ci.yml`, `.github/workflows/scoreboard.yml`, `.github/workflows/nightly.yml`, `.github/PULL_REQUEST_TEMPLATE.md`, `tests/support/work-queue-scope.test.ts`, `tests/support/race-scoreboard.test.ts`
- Context: The scoreboard cannot push to `main`. A script rewrites the block in `RACE.md`, CI rejects a stale block, and a workflow on `main` republishes the table to one issue. This same change records the priority rules, the message log, the definition of done, the nightly integration branch, and rollback.
- Acceptance criteria:
  - `RACE.md` scores done tasks and tells agents how a stalled claim is reclaimed.
  - `npm run scoreboard:check` fails when the scoreboard block does not match the queue.
  - `npm test` passes.

### SC-038 — North-star UI shell: minimalist top bar, tutor toggle, subject modes

- Module: ui
- Owner: bob
- Status: done
- Priority: P0
- Type: ui
- Points: 5
- Depends: SC-001
- Description: Hold the north-star page: a full-page blank canvas and exactly six top-bar tools (pen, eraser, color, thickness, undo, co-pilot), with the tutor as a side panel.
- Files in scope: `src/ui-shell/**`, `tests/ui-shell/**`, `WORK_QUEUE.md`, `RACE.md`
- Context: Depends on SC-001, which is done. SC-039 shipped the first page that follows `UI_SPEC.md`. This task is the design every later ui task has to follow: no quiz prompts, no text fields, and no extra tool icons. Color and thickness may also open from the pen. Subject modes (math, writing, plotting, coding) live in the co-pilot panel. Further chrome goes in this folder and must not edit `src/shell` until this task lists it. Engineering and the other stretch modes are P3 and are not part of this bar.
- Acceptance criteria:
  - The live page shows only pen, eraser, color, thickness, undo, and the co-pilot toggle, plus the one More menu from `UI_SPEC.md`.
  - The co-pilot is off until toggled, and then it is a side panel over the page.
  - There is no typed step form, sample-problem button, or text input on the page.
  - `npm test` passes.

### SC-039 — Full-page blank canvas replaces the typed quiz UI

- Module: shell
- Owner: bob
- Status: done
- Priority: P0
- Type: ui
- Points: 5
- Depends: SC-001
- Description: Replace the typed quiz UI with a full-page blank handwriting canvas and the six-icon top bar.
- Files in scope: `index.html`, `src/main.ts`, `src/shell/**`, `tests/shell/**`, `src/notebook/boot.ts`, `vite.config.ts`, `UI_SPEC.md`, `DECISIONS.md`, `WORK_QUEUE.md`
- Context: Depends on SC-001, which is done. The typed notebook is no longer mounted. The checker, storage, and the other library modules stay in the repo. `UI_SPEC.md` is the rule sheet for this page.
- Acceptance criteria:
  - The page mounts the ink canvas and a top bar with pen, eraser, color, thickness, undo, and co-pilot.
  - A test shows there is no text input on that page.
  - Pen and mouse draw. Touch scrolls unless finger drawing is turned on from More.
  - `npm test` passes.

### SC-040 — Adopt the free stack

- Module: math
- Owner: bob
- Status: done
- Priority: P0
- Type: infra
- Points: 5
- Description: Add perfect-freehand, KaTeX, function-plot, and Nerdamer, and keep math.js for numeric checks.
- Files in scope: `package.json`, `package-lock.json`, `src/render/**`, `src/plot/**`, `src/math-engine/**`, `tests/render/**`, `tests/plot/**`, `tests/math-engine/**`, `tests/support/boundaries.test.ts`, `tests/support/repo.test.ts`, `DECISIONS.md`, `DESIGN_QUESTIONS.md`, `WORK_QUEUE.md`
- Context: These libraries are free and permissively licensed. Nerdamer does symbolic calculus and algebra. math.js keeps numeric and unit checks, and matrices, because Nerdamer's linear algebra is thin. The page does not load Nerdamer. function-plot and KaTeX load when the co-pilot panel opens. Handwriting recognition stays deferred. See DQ-002.
- Acceptance criteria:
  - `src/math-engine` differentiates and integrates a known expression and rejects a wrong derivative.
  - `src/render` turns a sample formula into KaTeX HTML.
  - `src/plot` describes a sample curve without loading function-plot until mount.
  - `npm test` passes.

### SC-041 — Engineering mode: free body diagrams and force balances

- Module: engineering
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: ui
- Points: 5
- Depends: SC-038, SC-034, SC-024
- Description: Add an engineering subject mode that draws and checks free-body diagrams and force balances in the tutor's ink.
- Files in scope: `src/engineering/**`, `tests/engineering/**`, `WORK_QUEUE.md`
- Context: Stretch goal. It blocks nothing. Depends on SC-038 for subject modes, SC-034 for teaching ink, and SC-024 for vector math. The co-pilot draws vector arrows, a sum of forces, simple moments, and an equilibrium check on the handwriting canvas, in a color that is not the student's ink.
- Acceptance criteria:
  - A function records a force arrow and reports whether the forces balance.
  - A test covers a balanced pair and an unbalanced pair.
  - The folder does not import the shell.
  - `npm test` passes.

### SC-042 — Circuit analysis mode

- Module: modes
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: ui
- Points: 5
- Depends: SC-038, SC-034, SC-024
- Description: Add a circuit subject mode that reads a schematic and annotates currents and voltages in teaching ink.
- Files in scope: `src/modes/circuits/**`, `tests/modes/circuits/**`, `WORK_QUEUE.md`
- Context: Stretch goal. It blocks nothing. Depends on SC-038, SC-034, and SC-024 (node equations are linear systems). Node and mesh analysis stay in this folder. The co-pilot annotates the handwriting canvas. It does not edit the shell.
- Acceptance criteria:
  - A function accepts a tiny circuit description and returns annotated currents or voltages.
  - A test covers one solved circuit and one inconsistent reading.
  - `npm test` passes.

### SC-043 — Code review mode

- Module: modes
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: ui
- Points: 5
- Depends: SC-038, SC-034
- Description: Add a code-review subject mode that annotates handwritten or pasted code in teaching ink.
- Files in scope: `src/modes/code-review/**`, `tests/modes/code-review/**`, `WORK_QUEUE.md`
- Context: Stretch goal. It blocks nothing. Depends on SC-038 and SC-034. The persona reads code on the page and returns suggestion marks. It does not edit the shell and it does not call a paid model.
- Acceptance criteria:
  - A function turns a code note into suggestion marks with their own color.
  - A test covers one suggestion and an empty note.
  - `npm test` passes.

### SC-044 — Block diagram mode

- Module: modes
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: ui
- Points: 5
- Depends: SC-038, SC-034
- Description: Add a block-diagram subject mode for control systems, signal flow, and annotated loops.
- Files in scope: `src/modes/block-diagram/**`, `tests/modes/block-diagram/**`, `WORK_QUEUE.md`
- Context: Stretch goal. It blocks nothing. Depends on SC-038 and SC-034. Transfer-function reduction and loop annotations stay in this folder. Marks use the teaching ink color. The folder does not edit the shell.
- Acceptance criteria:
  - A function reduces a two-block series to one transfer function and returns an annotation.
  - A test covers that reduction and a loop that does not reduce.
  - `npm test` passes.

### SC-045 — Floor plan review mode

- Module: modes
- Owner: unassigned
- Status: queued
- Priority: P3
- Type: ui
- Points: 5
- Depends: SC-038, SC-034
- Description: Add a floor-plan subject mode that checks dimensions and critiques a layout in teaching ink.
- Files in scope: `src/modes/floor-plan/**`, `tests/modes/floor-plan/**`, `WORK_QUEUE.md`
- Context: Stretch goal for construction management and civil engineering. It blocks nothing. Depends on SC-038 and SC-034. The persona annotates the plan on the handwriting canvas. It does not edit the shell.
- Acceptance criteria:
  - A function flags a dimension that does not close and accepts one that does.
  - A test covers both.
  - `npm test` passes.

### SC-046 — Split handwriting into lines

- Module: segment
- Owner: codex
- Status: done
- Priority: P0
- Type: math
- Points: 5
- Depends: SC-001
- Description: Group ink strokes into handwritten lines so each line can be checked as a step.
- Files in scope: `src/segment/**`, `tests/segment/**`, `WORK_QUEUE.md`
- Context: This is the line-segmentation step of real-time math checking. Depends on SC-001, which is done. Strokes are already stored with points, pressure, and time. This folder does not recognize symbols and does not edit the shell. Recognition stays in SC-022 and is blocked on a free recognizer (DQ-002) if the candidates there fail.
- Acceptance criteria:
  - Given stroke points, a function returns lines in reading order, each line a list of stroke ids.
  - A test covers two stacked lines and an empty page.
  - No network call.
  - `npm test` passes.

### SC-047 — Flag a bad line on the canvas

- Module: flags
- Owner: bob
- Status: done
- Priority: P0
- Type: ui
- Points: 3
- Depends: SC-046, SC-023
- Description: Mark a broken handwritten line in place with a subtle red underline or margin mark.
- Files in scope: `src/flags/**`, `tests/flags/**`, `WORK_QUEUE.md`, `RACE.md`, `DECISIONS.md`
- Context: This is the last step of real-time math checking. Depends on SC-046 for the line bounds and SC-023 for the check. The mark is not a text box and not a quiz prompt. This folder returns the mark geometry. It does not edit the shell. The caller paints it.
- Acceptance criteria:
  - A broken line returns one underline or margin mark. An accepted line returns none.
  - A test covers both.
  - `npm test` passes.

### SC-048 — Make iPad writing reliable and surface live algebra feedback

- Module: shell
- Owner: codex
- Status: done
- Priority: P0
- Type: ui
- Points: 5
- Depends: SC-001
- Description: Make the notebook comfortable to write on with Apple Pencil, fingers for zoom, a visible eraser, and a first live error mark for a recognized broken algebra step.
- Files in scope: `src/shell/**`, `tests/shell/**`, `src/main.ts`, `index.html`, `src/recognition/**`, `tests/recognition/**`, `tests/support/boundaries.test.ts`, `UI_SPEC.md`, `DECISIONS.md`, `RACE.md`, `WORK_QUEUE.md`, `MESSAGES.md`
- Context: Finn directly requested palm-safe writing, pinch zoom, a visible eraser, clearer undo, and feedback when a handwritten equation is wrong. The Pencil hardware double-tap is a native iPadOS API and is not exposed to Safari; the web page must retain a clear on-page eraser control and support any standard pointer eraser button that a browser does expose. This task may use the local SC-022 recognizer and the existing synchronous algebra checker only through `src/main.ts`; the shell still must not import either module.
- Acceptance criteria:
  - Resting touch cannot select page text or discard a Pencil stroke; two fingers pinch the canvas between 0.5× and 3×.
  - The eraser shows its circular target and previews affected ink while active; the undo control is visually unambiguous.
  - A recognized pair of algebra lines is checked locally and a broken newest line gets a subtle red mark on the page.
  - The deployed iPad page works without an API key or a network math call after its local model is cached.
  - `npm test` passes.

### SC-049 — Refine iPad notebook input and recognition reliability

- Module: shell
- Owner: codex
- Status: done
- Priority: P0
- Type: ui
- Points: 5
- Depends: SC-001
- Description: Correct the Pencil, zoom, eraser-preview, pen-size, undo-icon, and local-recognition issues Finn found in the live iPad prototype.
- Files in scope: `src/shell/**`, `tests/shell/**`, `src/main.ts`, `index.html`, `src/recognition/**`, `tests/recognition/**`, `UI_SPEC.md`, `DECISIONS.md`, `RACE.md`, `WORK_QUEUE.md`, `MESSAGES.md`
- Context: This is a corrective user-observed regression pass. The page must favor dependable writing over clever gestures: a Pencil stroke is never blocked by touch handling, a palm cannot select the document, common finger contacts can pinch the page, and the local model is initialized before a math check. The shell may render feedback but must not import the recognizer or checker.
- Acceptance criteria:
  - The Undo glyph fits its button; pen width uses a slider; and a live eraser path is gray before the stroke is committed as removed.
  - Two ordinary fingers zoom the page while a Pencil continues to draw reliably.
  - The local CoMER engine is initialized before recognition and a recognized wrong algebra step reaches the checker.
  - `npm run check` passes.

### SC-050 — Wait for the Pages artifact before deploy

- Module: infra
- Owner: codex
- Status: done
- Priority: P0
- Type: infra
- Points: 1
- Description: Make the GitHub Pages workflow wait for its uploaded artifact to become visible before it asks Pages to deploy it.
- Files in scope: `.github/workflows/pages.yml`, `RACE.md`, `WORK_QUEUE.md`, `MESSAGES.md`
- Context: The current workflow builds and uploads successfully but GitHub's deploy action intermittently sees zero artifacts immediately afterward. This blocks Finn from receiving merged prototype updates. Poll the Actions artifact API with the workflow token, then invoke the unchanged deployment action only after the named Pages artifact exists.
- Acceptance criteria:
  - The workflow grants only the read permission needed to query Actions artifacts.
  - It polls for `github-pages` for a bounded time between upload and deploy.
  - A successful run deploys the current `main` revision.

### SC-051 — Make Pencil input responsive and Math Check actionable

- Module: shell
- Owner: codex
- Status: done
- Priority: P0
- Type: ui
- Points: 5
- Depends: SC-001, SC-022, SC-046
- Description: Stop a finished Pencil stroke from delaying the next one, and replace the placeholder co-pilot copy with a real, visible local math-check result.
- Note: Frame-coalesced ink rendering, lost-terminal-event recovery, visible Math Check states, and rapid-pointer interaction tests completed.
- Files in scope: `src/shell/**`, `tests/shell/**`, `src/main.ts`, `index.html`, `UI_SPEC.md`, `DECISIONS.md`, `RACE.md`, `WORK_QUEUE.md`, `MESSAGES.md`
- Context: Finn observed that a user cannot reliably write consecutive letters and that tapping the bell only reports that a tutor is coming. The canvas must render at display-frame cadence rather than reallocate its bitmap for every pointer movement, recover from a missing Pencil end event, and make the math checker state explicit: checking, insufficient ink, unreadable ink, correct step, or broken step. Recognition remains local and must never block or cancel handwriting.
- Acceptance criteria:
  - Rapid, back-to-back Pencil pointer sequences each become a stored stroke in an interaction-level test, including a recovery case where a prior Pencil end event is missing.
  - The co-pilot gives a user-visible result when they request a math check; a broken recognized pair marks the newer line and reports the problem instead of showing placeholder copy.
  - A check with fewer than two lines or unreadable handwriting explains what to do next rather than pretending it worked.
  - `npm run check` passes and the deployed iPad page shows the change.

### SC-052 — Keep saving off the Pencil input path

- Module: shell
- Owner: codex
- Status: done
- Priority: P0
- Type: ui
- Points: 3
- Depends: SC-051
- Description: Defer browser-storage writes until writing pauses, so page persistence cannot delay the next Pencil stroke.
- Note: Deferred persistence, page-close flush, writing-path benchmark record, and focused interaction tests completed.
- Files in scope: `src/main.ts`, `src/shell/**`, `tests/shell/**`, `docs/WRITE_LATENCY.md`, `DECISIONS.md`, `RACE.md`, `WORK_QUEUE.md`, `MESSAGES.md`
- Context: A finished Pencil stroke currently causes immediate localStorage serialization of the complete page. That work grows with every stroke and can run before the next letter. Keep the stroke path in memory, schedule one durable save after a quiet period, flush before the page closes, and record repeatable synthetic interaction measurements without claiming they are physical iPad results.
- Acceptance criteria:
  - Consecutive finished strokes do not synchronously call the storage writer for each one; one delayed save contains the latest page.
  - A page-close flush keeps the newest stroke.
  - A writing-interaction test and a performance record are included.
  - `npm run check` passes.

### SC-053 — Paint live Pencil ink without replaying the page

- Module: shell
- Owner: codex
- Status: done
- Priority: P0
- Type: ui
- Points: 5
- Depends: SC-052
- Description: Paint only the active Pencil stroke while writing, then redraw stored ink after the stroke ends.
- Note: Merged in fb0a0e5.
- Files in scope: `src/shell/**`, `tests/shell/**`, `docs/WRITE_LATENCY.md`, `RACE.md`, `WORK_QUEUE.md`, `MESSAGES.md`
- Context: Replaying every stored stroke on every Pencil move causes writing cost to grow with the page. The live pen path may paint its own ink directly; eraser preview and completed changes still use the normal frame redraw.
- Acceptance criteria:
  - Pen moves do not request a full-page redraw while the Pencil remains down.
  - Pen-up redraws committed ink; eraser preview remains correct.
  - An interaction test protects the live-ink fast path.
  - `npm run check` passes.

### SC-054 — Trigger automatic wrong-step flags from normal handwriting lines

- Module: math
- Owner: bob
- Status: done
- Priority: P0
- Type: math
- Points: 5
- Depends: SC-046, SC-022, SC-051
- Description: Make normal iPad-spaced handwritten equations reach local recognition and flag a recognized wrong second line automatically.
- Note: Reclaimed from a stalled Codex claim. Stacked-line segmentation, mouse and optional finger writing, empty coalesced-event fallback, eraser hit geometry, numeric false-line flags, and automatic recognized-step marks landed together so the five notebook basics can be checked on one page.
- Files in scope: `src/main.ts`, `src/segment/**`, `tests/segment/**`, `tests/math-feedback.test.ts`, `src/shell/**`, `tests/shell/**`, `src/recognition/**`, `tests/recognition/**`, `src/checker/algebra.ts`, `src/checker/index.ts`, `src/checker/README.md`, `tests/checker/algebra.test.ts`, `index.html`, `UI_SPEC.md`, `DECISIONS.md`, `docs/WRITE_LATENCY.md`, `RACE.md`, `WORK_QUEUE.md`, `MESSAGES.md`
- Context: The checker only runs after segmentation finds two lines. Its geometry must distinguish typical stacked iPad equations while retaining superscripts and fractions on their original equation line. The automated flow must prove a recognized wrong second line receives an in-page flag without pressing the Math Check button. This reclaim also covers the writing, erasing, latency, and recognition basics those flags depend on.
- Acceptance criteria:
  - Typical stacked equation geometry becomes two lines.
  - A test drives an automatic recognized wrong-step flow through to a feedback mark.
  - `npm run check` passes.

### SC-055 — Auto-neaten recognized letters and numbers

- Module: shell
- Owner: bob
- Status: done
- Priority: P1
- Type: ui
- Points: 5
- Depends: SC-001, SC-022
- Description: After a short pause, rewrite high-confidence handwritten digits, math letters, and basic operators as neat ink in place.
- Files in scope: `src/main.ts`, `src/shell/**`, `tests/shell/**`, `src/recognition/**`, `tests/recognition/**`, `tests/auto-neaten.test.ts`, `tests/math-feedback.test.ts`, `index.html`, `DECISIONS.md`, `docs/WRITE_LATENCY.md`, `RACE.md`, `WORK_QUEUE.md`, `MESSAGES.md`
- Context: Finn asked for automatic letter and number rewriting: if the page recognizes a number, clean it up and make it neat. Live Pencil ink stays on the current fast path. Recognition stays local. The Auto-neaten toggle lives in the existing More menu. Do not edit `src/checker/calculus.ts` or `tests/checker/calculus.test.ts`.
- Acceptance criteria:
  - High-confidence digits, letters, and operators rewrite to neat strokes matching position, size, color, and thickness.
  - Low-confidence or ambiguous ink stays untouched.
  - Undo restores the original raw strokes; a second undo removes them.
  - The eraser removes a neatened glyph; turning Auto-neaten off prevents rewriting.
  - Automatic math checking and live Pencil latency tests still pass.
  - `npm run check` passes.

### SC-056 — Customizable notebook settings

- Module: shell
- Owner: bob
- Status: done
- Priority: P1
- Type: ui
- Points: 5
- Depends: SC-039, SC-054, SC-055
- Description: Open a sectioned Settings sheet from More and let the student change paper, writing, math, and gesture options with live preview and on-device persistence.
- Files in scope: `src/main.ts`, `src/shell/**`, `tests/shell/**`, `src/recognition/**`, `tests/recognition/**`, `tests/auto-neaten.test.ts`, `tests/math-feedback.test.ts`, `index.html`, `DECISIONS.md`, `docs/WRITE_LATENCY.md`, `RACE.md`, `WORK_QUEUE.md`, `MESSAGES.md`
- Context: Finn asked for a more customizable settings page. The six-tool bar and `UI_SPEC.md` stay as they are: Settings opens from the existing More menu as a sheet, with no extra top-bar icons. Paper, ink response, eraser size, auto-neaten timing, automatic math flags, and gestures apply immediately and persist in `localStorage`. Settings writes stay off the live Pencil `pointermove` path. `src/settings` stays the copilot-toggle module owned by SC-004.
- Acceptance criteria:
  - More opens Settings without adding a top-bar icon.
  - Paper style, tone, spacing, eraser size, stroke response, smoothing, auto-neaten delay and strictness, automatic math checking, and multi-finger gestures change page behavior and survive a reload.
  - Reset restores defaults and leaves strokes on the page.
  - Live Pencil latency tests still pass.
  - `npm run check` passes.
