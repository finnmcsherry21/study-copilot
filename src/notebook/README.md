# Notebook

## Purpose

This is the typed notebook the page shows. It is a second composition root because `src/main.ts` belongs to the ink task. It wires the step panel, the sample problems, on-device save, and the history list. It does not draw ink.

## Public interface

Import from `src/notebook`.

- `mountNotebook(parent)` builds the notebook into that parent
- `verdictFor(previous, next)` runs the local checker and returns OK or Broken

Opening the site loads `boot.ts`, which mounts the notebook at the top of the page.

## Owner

Bob, for SC-035. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Working typed notebook. Ink stays on the shell task.

## Must not touch

- Do not edit `src/main.ts`, `index.html`, or `src/shell`.
- Do not edit `DECISIONS.md` while the ink task lists it.
