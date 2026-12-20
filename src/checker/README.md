# Checker

## Purpose

The checker decides whether a step is correct. It runs on the device with math.js, so the circle around a mistake does not wait on a model. The model may explain the mistake afterward. It does not get a vote on the decision.

Two checks ship in this stub:

- Algebra: is the new equation the same work as the line above?
- Units: can these quantities be combined?

## Public interface

Import from `src/checker`.

- `checkAlgebraStep(previous, next)` compares two equation strings
- `checkEquation(equation)` flags a false numeric identity such as `2 + 2 = 5`
- `checkUnits(expression)` combines one quantity
- Both return `{ ok, issues }`
- `ok: true` means `issues` is empty
- An issue `kind` is `'algebra'`, `'units'`, or `'syntax'`

Examples the tests lock in:

- `2x - 6 = 4` followed by `2x = -2` is a broken step (`2x = 10` would follow)
- `2(x-3)=4` followed by `2x-6=4` is accepted
- `x/2 = 3` followed by `x = 6` is accepted, and `x = 5` is broken
- `1/2 + 1/3 = 5/6` followed by `5/6 = 1/2 + 1/3` is accepted. Fraction arithmetic can leave a residual around `1e-16`, and that still counts as zero. `1/2 + 1/3 = 1` followed by `1 = 1` stays broken, because that sum is not 1.
- `(x+y)/2 = 3` followed by `x + y = 6` is accepted, and `x + y = 7` is broken
- `M/2 + N/3 = 1` followed by `3M + 2N = 6` is accepted, and `3M + 2N = 5` is broken
- `10 N + 2 m` is a units mismatch
- `10 N + 2 N` is accepted

For a single variable, two lines match when their "left minus right" polynomials are constant multiples. That treats distributing, dividing both sides, and clearing a numeric denominator as the same equation. With two or more symbols, math.js does not return that coefficient list, so the checker reads the monomials of the simplified residual and applies the same constant-multiple test. A residual that is not a polynomial of those monomials still has to match exactly. Two constant residuals are not treated as multiples of each other: `2 = 3` followed by `4 = 6` stays broken, because every pair of nonzero constants would otherwise look equivalent. Trig and unit-bearing algebra are outside this stub: a line the parser cannot read comes back as `syntax`, which means "not checked," and is different from a wrong step.

The character set is digits, letters, spaces, and `+ - * / ^ = ( ) .`. That keeps student text from being evaluated as a program.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21). Claim a checker task in `WORK_QUEUE.md` before editing.

## Status

Working for the sample algebra and units cases. Handwriting is not recognized here. Callers pass strings.

## Must not touch

- Do not import the shell, annotations, voice, settings, or the model client. Return a result. Let the caller place the circle.
- Do not send student work to the network from this folder.
- Do not change `checkAlgebraStep`, `checkEquation`, `checkUnits`, or `CheckResult` without a `DECISIONS.md` entry.
- Do not edit other module folders. Checker tests live in `tests/checker` and may be updated in a checker pull request.
