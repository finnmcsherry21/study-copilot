# Shell

## Purpose

The app shell is the notebook page. It owns the canvas surface, the page, and the ink strokes the student draws. iPad Safari is the first place this page has to feel good.

## Public interface

Import from `src/shell` (this folder's `index.ts`).

- `createShell(pageId?)` returns an `AppShell`
- `mountNotebookCanvas(container, shell)` mounts the full-page ink canvas
- `mountStudyPage(root, shell)` mounts that canvas plus the top bar and co-pilot panel
- `CanvasControls.setFeedback(marks)` paints non-editable error marks supplied by the composition root
- `CanvasControls.onToolChanged(handler)` keeps the visible pen/eraser control in sync with pointer input
- `AppShell.page` is the current `NotebookPage`
- `AppShell.addStroke(points, ink?)` stores one finished stroke and tells listeners
- `AppShell.undo()`, `redo()`, `clear()`, `removeStrokes(ids)`, and `replaceStrokes(ids, replacements)` edit that ink
- `StudyPage.getAutoNeaten()` reports the Auto-neaten toggle, which starts on
- `StudyPage.getSettings()` reports paper, writing, math, and gesture settings
- Settings open from More and persist in `study-copilot.settings`
- `loadInk(store)` and `saveInk(store, strokes)` keep strokes in `study-copilot.ink`
- `Point` is `{ x, y, t, pressure }` where `t` is milliseconds since the stroke started and `pressure` defaults to 0.5

`src/main.ts` and `index.html` are the browser entry. They may import other modules only through each module's public index. Keep that file thin: show the page, do not hide feature logic in it.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21). Claim a shell task in `WORK_QUEUE.md` before editing.

## Status

The base ink canvas captures Pointer Events from an Apple Pencil, a mouse, and — when **Draw with finger** is on — a narrow finger. Touch otherwise pans and pinches; wide contacts are ignored as palms. Browser text selection is disabled on the notebook. The eraser shows a circular target and grays the strokes it will remove. Finished strokes are filled outlines from perfect-freehand, redrawn after a resize at the device pixel ratio, and stored with pressure. Browser-only pixel drawing stays in `mount-notebook-canvas.ts`; the shell bookkeeping is covered by Node tests.

## Must not touch

- Do not import the checker, the model client, voice, settings, annotations, KaTeX, function-plot, or Nerdamer from files in this folder. The page reports strokes. Another module decides what they mean.
- Do not read or write API keys.
- Do not change `AppShell`, `Stroke`, or `Point` without a `DECISIONS.md` entry. `replaceStrokes` is the one-step rewrite used by auto-neatening.
- Leave `src/annotations`, `src/voice`, `src/settings`, `src/api`, and `src/checker` alone.
