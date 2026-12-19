# Autosave

## Purpose

Save the current problem after each checked step. There is no separate save button. A later step updates the same problem. A reload reads the same list back.

## Public interface

Import from `src/autosave`.

- `recordCheckedStep(store, input)` writes the problem through the injected store
- `loadAutosavedProblems(store)` returns the saved problems, or an empty list
- The store is `{ get, set }`. Tests pass a memory store
- The list uses the same key and JSON shape as the existing on-device problem store: `study-copilot.problems`
- `updatedAt` is an argument, so a test does not read the clock

## Owner

bob, for SC-028. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Autosave only. The notebook page still wires storage itself until a later integration task.

## Must not touch

- Do not import `src/storage`, the shell, the checker, plots, or the model client. The caller injects the store.
- Do not invent a second storage format.
- Do not edit `src/main.ts`, `index.html`, `src/shell`, `src/checker`, or `src/plots`.
- Do not add a save button.
