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

## Shared reservation rule

An edit to this file becomes visible to other agents only after its branch is pushed and a draft pull request is open. A draft pull request whose title or body names a task ID is the live reservation for that task. Before starting code, every agent must check the open draft pull requests as well as this queue. CI rejects a pull request when another open pull request already reserves the same task ID.

## Tasks

### SC-001 — Draw ink on the page

- Module: shell
- Owner: codex
- Status: done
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
- Owner: bob
- Status: done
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
- Description: Turn pen strokes into a math line, after comparing free recognizers.
- Files in scope: `src/recognition/**`, `tests/recognition/**`, `tests/support/work-queue-scope.test.ts`, `public/models/comer/**`, `package.json`, `package-lock.json`, `DECISIONS.md`, `WORK_QUEUE.md`
- Context: Depends on SC-001 for live ink. This folder accepts stroke points as input and does not edit the shell, `index.html`, or `src/main.ts`. `DECISIONS.md` is listed by SC-001, so this task must not edit it while that task is active. Compare free recognizers that can run in iPad Safari first, and record the choice in this folder's README using the ADR headings (date, status, decision, rationale, alternatives). Copy that entry into `DECISIONS.md` only after SC-001 no longer lists that file.
- Acceptance criteria:
  - The README names the free options that were compared and the one this folder will use.
  - A function accepts a list of strokes and returns a math line string, or a clear "not recognized" result.
  - Tests cover one recognized fixture and one empty stroke list, without a network call.
  - The folder does not import the shell or the model client.
  - `npm test` passes.

### SC-023 — Check calculus steps

- Module: checker
- Owner: unassigned
- Status: queued
- Description: Accept or reject a derivative, an integral, or a limit.
- Files in scope: `src/checker/calculus.ts`, `tests/checker/calculus.test.ts`, `WORK_QUEUE.md`
- Context: The checker already judges algebra and units on the device. A calculus step should get the same yes-or-no, still locally and still synchronously. ADR-003 and ADR-004 apply. Do not edit `src/checker/index.ts` in this task; a later task publishes the export.
- Acceptance criteria:
  - A derivative step, an integral step, and a limit step each have a test that accepts a correct line and flags a wrong one.
  - The check stays synchronous and does not call the network or the model.
  - `npm test` passes, including the latency budget test.

### SC-024 — Check linear algebra steps

- Module: checker
- Owner: unassigned
- Status: queued
- Description: Accept or reject a matrix step or a small linear system.
- Files in scope: `src/checker/linear.ts`, `tests/checker/linear.test.ts`, `WORK_QUEUE.md`
- Context: Systems of equations and small matrices show up in statics and circuits. This file judges those steps on the device. ADR-003 applies. Do not edit `src/checker/index.ts` or `src/checker/calculus.ts` here.
- Acceptance criteria:
  - A 2 by 2 system has a test that accepts a correct solution and flags a wrong one.
  - A matrix addition or multiplication has a test that flags a mismatch.
  - The check stays synchronous and local.
  - `npm test` passes, including the latency budget test.

### SC-025 — Publish calculus and linear checks

- Module: checker
- Owner: unassigned
- Status: queued
- Description: Export the calculus and linear checks from the checker index.
- Files in scope: `src/checker/index.ts`, `WORK_QUEUE.md`
- Context: Depends on SC-023 and SC-024. Do not start until both of those are done, so the files this index re-exports already exist. This task only edits the public index.
- Acceptance criteria:
  - `src/checker` exports the calculus check and the linear check.
  - `npm test` passes.

### SC-026 — Draw plots and charts

- Module: plots
- Owner: unassigned
- Status: queued
- Description: Render a line plot and a simple bar chart into a container.
- Files in scope: `src/plots/**`, `tests/plots/**`, `WORK_QUEUE.md`
- Context: Finn wants basic charts beside the work. This folder draws into a canvas or SVG element the caller provides. Placing that drawing on the ink page depends on SC-001, so this task does not edit the shell. No new chart library.
- Acceptance criteria:
  - A function returns the points or bars for a line plot and for a bar chart from a list of numbers.
  - A test covers a two-point line and a chart with two bars.
  - The folder does not import the shell or the checker.
  - `npm test` passes.

### SC-027 — Render a table

- Module: tables
- Owner: unassigned
- Status: queued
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
- Owner: unassigned
- Status: queued
- Description: Save the current problem after each checked step without a separate save button.
- Files in scope: `src/autosave/**`, `tests/autosave/**`, `WORK_QUEUE.md`
- Context: Depends on SC-016 for the on-device store. This folder schedules a save through an injected store. It does not import `src/storage` while that task is active, and it does not edit the shell.
- Acceptance criteria:
  - Recording a checked step writes the problem through the injected store.
  - A second step updates the same problem instead of creating a duplicate.
  - Tests cover the first save and the update.
  - `npm test` passes.

### SC-029 — Export and back up a session

- Module: backup
- Owner: unassigned
- Status: queued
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
- Owner: unassigned
- Status: queued
- Description: Turn the lines and marks on the page into a prompt the model can read.
- Files in scope: `src/page-context/**`, `tests/page-context/**`, `WORK_QUEUE.md`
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
- Description: Place the tutor's next step on the page in ink that is not the student's.
- Files in scope: `src/hints/**`, `tests/hints/**`, `WORK_QUEUE.md`
- Context: Depends on SC-001 to draw on the ink page, on SC-002 to paint marks, and on SC-033 for the hint text. This folder records a hint mark with its own color and does not edit the shell or `src/annotations` while those tasks list those files. The caller paints the mark.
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

### SC-038 — Full-screen pen-only notebook

- Module: shell
- Owner: codex
- Status: in-progress
- Description: Make the live prototype a full-screen iPad notebook that accepts pen input and ignores finger and mouse input.
- Files in scope: `src/main.ts`, `src/shell/mount-notebook-canvas.ts`, `src/shell/README.md`, `index.html`, `tests/shell/**`, `WORK_QUEUE.md`
- Acceptance criteria:
  - The page contains only the notebook writing surface.
  - The writing surface fills the visible screen on iPad Safari.
  - Only Pointer Events with `pointerType` of `pen` create strokes; touch and mouse input do nothing.
  - The canvas stays sharp on high-density displays and `npm test` passes.
