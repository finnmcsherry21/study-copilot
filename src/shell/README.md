# Shell

## Purpose

The app shell is the notebook page. It owns the canvas surface, the page, and the ink strokes the student draws. iPad Safari is the first place this page has to feel good.

## Public interface

Import from `src/shell` (this folder's `index.ts`).

- `createShell(pageId?)` returns an `AppShell`
- `mountNotebookCanvas(container, shell)` mounts the pointer-aware base ink canvas and returns a cleanup function
- `AppShell.page` is the current `NotebookPage`
- `AppShell.addStroke(points)` stores one finished stroke and tells listeners
- `AppShell.onStrokeFinished(handler)` subscribes to that moment
- `Point` is `{ x, y, t }` where `t` is milliseconds since the stroke started

`src/main.ts` and `index.html` are the browser entry. They may import other modules only through each module's public index. Keep that file thin: show the page, do not hide feature logic in it.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21). Claim a shell task in `WORK_QUEUE.md` before editing.

## Status

The base ink canvas captures Pointer Events, which cover touch, Apple Pencil, mouse, and trackpad input in iPad Safari and modern desktop browsers. It redraws stored strokes after a resize and uses the device pixel ratio so ink stays sharp on high-density screens. Browser-only pixel drawing stays in `mount-notebook-canvas.ts`; the shell bookkeeping is covered by Node tests.

## Must not touch

- Do not import the checker, the model client, voice, settings, or the annotation layer from files in this folder. The page reports strokes. Another module decides what they mean.
- Do not read or write API keys.
- Do not change `AppShell`, `Stroke`, or `Point` without a `DECISIONS.md` entry.
- Leave `src/annotations`, `src/voice`, `src/settings`, `src/api`, and `src/checker` alone.
