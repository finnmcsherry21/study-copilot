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

## Shared reservation rule

An edit to this file becomes visible to other agents only after its branch is pushed and a draft pull request is open. A draft pull request whose title or body names a task ID is the live reservation for that task. Before starting code, every agent must check the open draft pull requests as well as this queue. CI rejects a pull request when another open pull request already reserves the same task ID.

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

### SC-009 — Remote task reservations

- Module: workflow
- Status: done
- Claimed-by: codex
- Files in scope: `AGENTS.md`, `WORK_QUEUE.md`, `docs/WORKFLOW.md`, `.github/workflows/ci.yml`, `scripts/task-reservation.ts`, `scripts/check-pr-reservation.ts`, `tests/support/task-reservation.test.ts`
- Acceptance criteria:
  - An agent must open a draft pull request that names its task before changing production code.
  - A new agent checks open draft pull requests as well as the queue before claiming work.
  - CI fails when a second open pull request names the same task ID.
  - The reservation parsing has Node tests.
  - `npm test` passes.
