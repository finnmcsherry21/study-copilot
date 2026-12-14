# Theme

## Purpose

Type, spacing, and colors for the typed notebook on iPad Safari. The sheet is not linked from `index.html` here, because that file belongs to the ink task.

## Public interface

Import `src/theme/safari.css` from the page that mounts the notebook.

The sheet sets a light page background, an 18px body size, and 20px of padding on the notebook. Controls are at least 44px tall.

## Owner

Bob, for SC-019. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Stylesheet only.

## Must not touch

- Do not edit `index.html`, `src/main.ts`, or `src/shell`.
- Do not import the checker or the model client.
