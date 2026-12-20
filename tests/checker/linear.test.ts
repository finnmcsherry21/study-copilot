import { describe, expect, it } from 'vitest'
import {
  checkLinearStep,
  checkLinearSystem,
  checkMatrixAddition,
  checkMatrixMultiplication,
} from '../../src/checker/linear'

describe('linear algebra checker', () => {
  it('accepts a correct 2 by 2 solution from math.js lusolve and flags a wrong one', () => {
    expect(checkLinearSystem('x + y = 3; x - y = 1', 'x = 2, y = 1')).toEqual({
      ok: true,
      issues: [],
    })
    expect(checkLinearSystem('2*x + y = 5; x - y = 1', 'x = 2, y = 1').ok).toBe(true)
    const wrong = checkLinearSystem('x + y = 3; x - y = 1', 'x = 3, y = 0')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts a claimed solution written as a pair of values and flags a mismatch', () => {
    expect(checkLinearSystem('x + y = 3; x - y = 1', '[2, 1]').ok).toBe(true)
    const wrong = checkLinearSystem('x + y = 3; x - y = 1', '[1, 2]')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts matrix addition and flags a wrong entry', () => {
    expect(
      checkMatrixAddition('[[1, 2], [3, 4]]', '[[5, 6], [7, 8]]', '[[6, 8], [10, 12]]'),
    ).toEqual({ ok: true, issues: [] })
    const wrong = checkMatrixAddition('[[1, 2], [3, 4]]', '[[5, 6], [7, 8]]', '[[6, 8], [10, 11]]')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('flags a matrix addition dimension mismatch', () => {
    const mismatch = checkMatrixAddition('[[1, 2], [3, 4]]', '[[1, 2, 3], [4, 5, 6]]', '[[2, 4], [7, 9]]')
    expect(mismatch.ok).toBe(false)
    expect(mismatch.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts matrix multiplication and flags a wrong entry', () => {
    expect(
      checkMatrixMultiplication('[[1, 2], [3, 4]]', '[[5, 6], [7, 8]]', '[[19, 22], [43, 50]]'),
    ).toEqual({ ok: true, issues: [] })
    const wrong = checkMatrixMultiplication(
      '[[1, 2], [3, 4]]',
      '[[5, 6], [7, 8]]',
      '[[19, 22], [43, 49]]',
    )
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('flags a matrix multiplication dimension mismatch', () => {
    const mismatch = checkMatrixMultiplication(
      '[[1, 2], [3, 4]]',
      '[[1, 2, 3], [4, 5, 6], [7, 8, 9]]',
      '[[1, 0], [0, 1]]',
    )
    expect(mismatch.ok).toBe(false)
    expect(mismatch.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts a correct matrix line and flags a wrong line', () => {
    expect(checkLinearStep('[[1, 2], [3, 4]] + [[5, 6], [7, 8]] = [[6, 8], [10, 12]]')).toEqual({
      ok: true,
      issues: [],
    })
    expect(
      checkLinearStep('[[1, 2], [3, 4]] * [[5, 6], [7, 8]] = [[19, 22], [43, 50]]').ok,
    ).toBe(true)
    const wrong = checkLinearStep('[[1, 2], [3, 4]] + [[5, 6], [7, 8]] = [[6, 8], [10, 11]]')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts a 2 by 2 system followed by the math.js lusolve solution and flags a wrong step', () => {
    expect(checkLinearStep('x + y = 3; x - y = 1', 'x = 2, y = 1')).toEqual({
      ok: true,
      issues: [],
    })
    const wrong = checkLinearStep('x + y = 3; x - y = 1', 'x = 0, y = 3')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts consecutive matrix lines that restate a correct result', () => {
    expect(
      checkLinearStep(
        '[[1, 2], [3, 4]] + [[5, 6], [7, 8]] = [[6, 8], [10, 12]]',
        '[[6, 8], [10, 12]] = [[6, 8], [10, 12]]',
      ).ok,
    ).toBe(true)
  })

  it('flags a consecutive matrix line that does not follow', () => {
    const wrong = checkLinearStep(
      '[[1, 2], [3, 4]] + [[5, 6], [7, 8]] = [[6, 8], [10, 12]]',
      '[[6, 8], [10, 12]] = [[6, 8], [10, 0]]',
    )
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('stays synchronous and inside the local latency budget', () => {
    checkMatrixAddition('[[1, 2], [3, 4]]', '[[5, 6], [7, 8]]', '[[6, 8], [10, 12]]')
    checkMatrixMultiplication('[[1, 2], [3, 4]]', '[[5, 6], [7, 8]]', '[[19, 22], [43, 50]]')
    checkLinearSystem('x + y = 3; x - y = 1', 'x = 2, y = 1')
    checkLinearStep('[[1, 2], [3, 4]] + [[5, 6], [7, 8]] = [[6, 8], [10, 12]]')

    const samples = 20
    const started = performance.now()
    for (let index = 0; index < samples; index += 1) {
      checkMatrixAddition('[[1, 2], [3, 4]]', '[[5, 6], [7, 8]]', '[[6, 8], [10, 12]]')
      checkMatrixMultiplication('[[1, 2], [3, 4]]', '[[5, 6], [7, 8]]', '[[19, 22], [43, 50]]')
      checkLinearSystem('x + y = 3; x - y = 1', 'x = 2, y = 1')
      checkLinearStep('x + y = 3; x - y = 1', 'x = 2, y = 1')
    }
    const averageMs = (performance.now() - started) / samples
    expect(averageMs).toBeLessThan(50)
  })
})
