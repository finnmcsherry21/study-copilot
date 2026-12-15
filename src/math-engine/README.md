# Math engine

## Purpose

Symbolic algebra and calculus. Nerdamer differentiates, integrates, simplifies, expands, and solves. Numeric checks and unit checks stay in `src/checker` on math.js. Matrix steps use math.js too, because Nerdamer's linear algebra is thin.

## Public interface

Import from `src/math-engine` (this folder's `index.ts`).

- `derivative(expression, variable?)` returns the symbolic derivative.
- `integrate(expression, variable?)` returns the symbolic integral.
- `simplify(expression)` and `expand(expression)` rewrite an expression.
- `solve(expression, variable?)` solves `expression = 0`.
- `derivativeMatches(expression, claimed, variable?)` is true when the claimed derivative is the symbolic one.

The page does not import this folder, so Nerdamer is not in the first paint.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21).

## Status

The wrappers cover the operations the calculus and algebra checks need. They do not draw on the page and they do not decide what a handwritten line says.

## Must not touch

- Do not import the shell, the checker, or the model client from this folder.
- Do not remove math.js from `src/checker`.
- Do not read or write API keys.
