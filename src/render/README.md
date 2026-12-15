# Render

## Purpose

Turn a TeX string into HTML with KaTeX. The handwriting page uses it inside the co-pilot panel, and only after that panel opens.

## Public interface

Import from `src/render` (this folder's `index.ts`).

- `renderMathHtml(tex)` returns a KaTeX HTML string. It does not create a DOM node, so tests can run in Node.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21).

## Status

One sample integral is rendered when the co-pilot panel opens. No other page text is set in TeX yet.

## Must not touch

- Do not import the shell, the checker, or the model client from this folder.
- Do not add a second math renderer.
