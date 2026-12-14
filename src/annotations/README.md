# Annotations

## Purpose

The annotation layer draws on top of the student's page. A wrong sign gets a small circle on that spot. A tutor line or a spoken answer can also land as text beside the work.

## Public interface

Import from `src/annotations`.

- `createAnnotationLayer()` returns an `AnnotationLayer`
- `add(mark)` stores a circle or a text mark and assigns an id
- `list()` returns the current marks
- `clear()` removes them
- A circle mark is `{ kind: 'circle', x, y, radius, label? }`
- A text mark is `{ kind: 'text', x, y, text }`

The layer stores marks. It does not decide whether a step is wrong.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21). Claim an annotations task in `WORK_QUEUE.md` before editing.

## Status

Stub. Marks live in memory. They are not painted onto a canvas yet.

## Must not touch

- Do not import the checker, the shell, voice, settings, or the model client from this folder. Callers pass coordinates and text in.
- Do not change `Mark` or `AnnotationLayer` without a `DECISIONS.md` entry.
- Do not edit `src/main.ts`, `index.html`, or any other module folder.
