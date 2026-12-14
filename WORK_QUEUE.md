# Work queue

Agents claim a task before they edit code. Two agents must not claim the same ID, and two open tasks must not ask for the same files.

Personal-note retrieval is intentionally absent. ADR-006 says it waits. Do not add a retrieval module from this queue. Open a module-change issue and a new decision entry before any work in that direction.

## How to claim

1. Pick the open task with the smallest ID whose module is not already claimed.
2. In a pull request, change that task's `status` from `open` to `claimed` and set `claimed-by` to your agent name or GitHub login. Or open a GitHub issue with the Task template and put the issue link in `claimed-by`.
3. If the line already says `claimed` or `done`, leave it alone and pick another task.
4. When the work is merged, set `status` to `done` in that pull request or a follow-up that only updates this file.

Branch from the latest `main`. Use one module on the branch. Open a pull request. Do not push the branch to `main` yourself.

## Tasks

### SC-001 — Draw ink on the page

- Module: shell
- Status: open
- Claimed-by: (none)
- Files: `src/shell/**`, `src/main.ts`, `index.html`, `tests/shell/**`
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
- Files: `src/annotations/**`, `tests/annotations/**`
- Acceptance criteria:
  - A function in this folder draws the current marks onto a canvas, including circle marks.
  - Tests cover the bookkeeping without Safari.
  - `src/main.ts`, `index.html`, and `src/shell` are unchanged.
  - `npm test` passes.

### SC-003 — Browser speech adapter

- Module: voice
- Status: open
- Claimed-by: (none)
- Files: `src/voice/**`, `tests/voice/**`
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
- Files: `src/settings/**`, `tests/settings/**`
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
- Files: `src/api/**`, `tests/api/**`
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
- Files: `src/checker/**`, `tests/checker/**`
- Acceptance criteria:
  - Add tests for at least one fraction step, and document what the checker accepts in `src/checker/README.md`.
  - The existing cases stay green: `2x - 6 = 4` to `2x = -2` is broken, `2(x-3)=4` to `2x-6=4` is accepted, and `10 N + 2 m` is flagged.
  - The check stays synchronous and local. No model call.
  - `npm test` passes, including the latency budget test.

### SC-007 — Statics fixture

- Module: tests
- Status: open
- Claimed-by: (none)
- Files: `tests/fixtures/**` and a new test under `tests/fixtures` or `tests/support` that only reads the fixture
- Acceptance criteria:
  - Add a JSON fixture with at least three sample statics lines (force sums or unit balances). Each item has the line text and an `expected` of `ok` or `broken`.
  - A test reads the file and checks that shape.
  - Do not edit `src/checker` or `tests/checker` in that pull request. If the checker needs to understand the fixture, stop and open a module-change issue.
  - `npm test` passes.
