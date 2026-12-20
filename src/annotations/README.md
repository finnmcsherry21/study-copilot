# Annotations

## Purpose

The annotation layer draws on top of the student's page. A wrong sign gets a small circle on that spot. A tutor line or a spoken answer can also land as text beside the work.

## Public interface

Import from `src/annotations`.

- `createAnnotationLayer()` returns an `AnnotationLayer`
- `add(mark)` stores a circle or a text mark and assigns an id
- `list()` returns copies of the current marks, in the order they were added
- `clear()` removes them
- `paint(context)` draws the current marks onto a canvas context
- `redraw(context, size?)` clears the overlay, then draws the current marks
- `painted()` returns the ids drawn on the last paint or redraw
- `needsRedraw()` is true after `add` or `clear` until the next paint or redraw
- `paintMarks(context, marks)` draws a mark list without owning the layer
- `redrawOverlay(context, marks, size?)` clears, then draws that list
- `clearOverlay(context, size?)` clears the overlay canvas
- A circle mark is `{ kind: 'circle', x, y, radius, label? }`
- A text mark is `{ kind: 'text', x, y, text }`
- An overlay context is the canvas 2D methods this folder calls: `save`, `restore`, `clearRect`, `beginPath`, `arc`, `stroke`, and `fillText`

The layer stores marks and paints them. It does not decide whether a step is wrong. Wiring the overlay onto the notebook page waits for a later page task.

## Owner

bob, for SC-002. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Marks live in memory and paint onto a caller-provided overlay context. The notebook page does not mount this overlay yet.

## Must not touch

- Do not import the checker, the shell, voice, settings, or the model client from this folder. Callers pass coordinates and text in.
- Do not change `Mark` or `AnnotationLayer` without a `DECISIONS.md` entry.
- Do not edit `src/main.ts`, `index.html`, or any other module folder.
