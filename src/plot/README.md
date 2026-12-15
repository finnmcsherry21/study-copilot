# Plot

## Purpose

A small wrapper around function-plot. The blank page can draw one sample curve inside the co-pilot panel. It does not import the library until that panel opens.

## Public interface

Import from `src/plot` (this folder's `index.ts`).

- `samplePlot(fn?)` returns the function, width, and height for a curve. The default function is `x^2`.
- `mountPlot(target, spec)` draws that curve into an element. It loads function-plot on demand.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21).

## Status

The sample is hidden until the co-pilot is turned on. Charts on the page itself wait for a later task.

## Must not touch

- Do not import the shell, the checker, or the model client from this folder.
- Do not add another chart library.
