# Demo

## Purpose

Three sample problems the notebook can preload: an algebra chain that ends on the wrong step `2x = -2`, a statics force sum, and Ohm's law (`12 = 2 * R` to `R = 6`, with `R = 24` flagged).

## Public interface

Import from `src/demo`.

- `demoProblems()` returns the three problems
- `stepsInOrder(problem)` returns that problem's steps from first to last
- Each step has `expected` of `ok` or `broken`

This folder does not judge the lines. The page does.

## Owner

Bob, for SC-020. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Script only. It is not drawn on the ink page.

## Must not touch

- Do not import the checker or the shell.
- Do not edit `src/main.ts` or `index.html`.
