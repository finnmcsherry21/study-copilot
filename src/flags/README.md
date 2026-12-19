# Flags

## Purpose

Turn a checked handwritten line into a subtle in-place mark. A broken line gets one red underline, or a margin bar if the caller asks for that style. The mark sits on the line's bounds from segmentation. This folder returns geometry. The caller paints it.

The mark is not a text box and not a quiz prompt.

## Public interface

Import from `src/flags`.

- `flagBadLine(line)` returns one mark for a broken line, or `undefined` otherwise
- `flagBadLines(lines)` returns the marks for a stack, skipping lines that should stay clean
- `verdictFromCheck(check)` maps a checker `{ ok, issues }` result onto `broken`, `accepted`, `unreadable`, or `unmarked`
- A line is `{ x, y, width, height, check? }`. Bounds match `InkLine` from `src/segment`
- `check` may be a checker result, a verdict string, or omitted
- A mark is `{ kind, x, y, width, height, color }` with `kind` of `underline` or `margin`
- Algebra and units failures are broken. A syntax failure is unreadable and gets no mark

## Owner

bob, for SC-047. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Geometry only. The notebook page still paints its own feedback marks until a later wiring task.

## Must not touch

- Do not import the checker, segmentation, the shell, or the model client. Callers pass bounds and check results in.
- Do not edit `src/shell`, `src/checker`, `src/ui-shell`, `src/main.ts`, or `index.html`.
- Do not draw on a canvas from this folder.
