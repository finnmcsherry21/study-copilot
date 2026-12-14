# Tests

## Purpose

Tests lock the public behavior of each module and the walls between modules. `npm test` runs them. Continuous integration runs the same command on every pull request and on every push to `main`.

## Public interface

- One folder per module: `tests/shell`, `tests/annotations`, `tests/voice`, `tests/settings`, `tests/api`, `tests/checker`
- `tests/support` checks boundaries, the guidepost docs, and that active work-queue tasks do not share files
- A test imports that module's public index, `vitest`, and Node built-ins
- Run everything with `npm test`

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21). Claim a tests task in `WORK_QUEUE.md` before editing.

## Status

Scaffold. Every module has a passing example. The checker examples cover the broken algebra step, the valid distribution step, and the newtons-plus-meters mismatch.

## Must not touch

- Do not import one module's tests from another module's source, and do not import a second `src` module from a module test. `tests/support/boundaries.test.ts` fails the run when that happens.
- Do not weaken `tests/checker` so a known bad step passes.
- Do not change `tests/support/boundaries.test.ts` without a `DECISIONS.md` entry. That file is the wall between agents.
- Do not edit `src` from a tests-only task. If a test needs a new public behavior, claim the module that owns it, or open a module-change issue.
