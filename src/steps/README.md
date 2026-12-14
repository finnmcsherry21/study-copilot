# Steps

## Purpose

The student types the line they already had and the line they just wrote. This folder decides how to ask for a verdict and how to show it. It does not decide the math.

## Public interface

Import from `src/steps`.

- `judgeStep(previous, next, checker)` returns `{ ok, headline, detail }`
- `headline` is `OK` or `Broken`
- `detail` is the checker's reason
- A new line with no equals sign is sent to `checker.checkUnits`
- A new line with an equals sign is sent to `checker.checkAlgebra`
- An empty line is `Broken` and is not sent to the checker
- `createStepPanel(checker)` builds the form. The page inserts `panel.element`

## Owner

Bob, for SC-015. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Typed entry works. It is not mounted on the ink page. Callers pass a checker in.

## Must not touch

- Do not import the shell, the checker, voice, settings, annotations, or the model client. The checker is an argument.
- Do not edit `src/main.ts`, `index.html`, or the ink canvas.
- Do not change `StepVerdict` or `LineChecker` without a `DECISIONS.md` entry. That file is owned by the ink task until it is done.
