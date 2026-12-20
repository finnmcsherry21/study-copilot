# Page context

## Purpose

Turn the lines, an optional units note, and any text marks on the page into one prompt the tutor model can read. The caller already has that text. This folder does not read ink, call the model, or open the network.

## Public interface

Import from `src/page-context`.

- `formatPagePrompt(page)` returns one prompt string
- `page` is `{ lines?, unitsNote?, marks? }`
- `lines` are strings in reading order
- `unitsNote` is an optional units reminder
- `marks` are strings or `{ text }` / `{ label }` objects
- Blank lines, a blank units note, and marks with no text are dropped
- An empty page returns `EMPTY_PAGE_PROMPT`, which says the page is empty

## Owner

bob, for SC-032. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Prompt formatting only. Wiring into the tutor and the notebook page waits for a later task.

## iPad Safari fallback

This is a pure string function. It uses no speech, canvas, or Safari APIs, so it runs anywhere the rest of the TypeScript app runs, including iPad Safari. If a later voice path cannot read the page, the caller can pass an empty snapshot and the prompt will say the page is empty.

## Must not touch

- Do not import the model client, the shell, annotations, or any other module. The caller passes plain text in.
- Do not call the network or the model.
- Do not edit `src/api`, `src/shell`, `src/annotations`, `src/main.ts`, or `index.html`.
