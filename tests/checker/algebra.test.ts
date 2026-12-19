import { describe, expect, it } from 'vitest'
import { checkAlgebraStep, checkEquation } from '../../src/checker'

describe('algebra checker', () => {
  it('flags 2x - 6 = 4 followed by 2x = -2', () => {
    const result = checkAlgebraStep('2x - 6 = 4', '2x = -2')
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts 2(x-3)=4 followed by 2x-6=4', () => {
    const result = checkAlgebraStep('2(x-3)=4', '2x-6=4')
    expect(result).toEqual({ ok: true, issues: [] })
  })

  it('accepts adding 6 to both sides, and dividing both sides', () => {
    expect(checkAlgebraStep('2x - 6 = 4', '2x = 10').ok).toBe(true)
    expect(checkAlgebraStep('2x - 6 = 4', 'x - 3 = 2').ok).toBe(true)
  })

  it('accepts multiplying x/2 = 3 through to x = 6', () => {
    expect(checkAlgebraStep('x/2 = 3', 'x = 6')).toEqual({ ok: true, issues: [] })
  })

  it('flags x/2 = 3 followed by x = 5', () => {
    const result = checkAlgebraStep('x/2 = 3', 'x = 5')
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts swapping the sides of 1/2 + 1/3 = 5/6', () => {
    expect(checkAlgebraStep('1/2 + 1/3 = 5/6', '5/6 = 1/2 + 1/3')).toEqual({
      ok: true,
      issues: [],
    })
  })

  it('accepts restating 2/7 + 3/7 = 5/7 as 5/7 = 5/7', () => {
    expect(checkAlgebraStep('2/7 + 3/7 = 5/7', '5/7 = 5/7')).toEqual({
      ok: true,
      issues: [],
    })
  })

  it('flags 1/2 + 1/3 = 1 followed by 1 = 1', () => {
    const result = checkAlgebraStep('1/2 + 1/3 = 1', '1 = 1')
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts clearing the denominator in (x+y)/2 = 3', () => {
    expect(checkAlgebraStep('(x+y)/2 = 3', 'x + y = 6')).toEqual({ ok: true, issues: [] })
  })

  it('flags clearing (x+y)/2 = 3 to the wrong sum', () => {
    const result = checkAlgebraStep('(x+y)/2 = 3', 'x + y = 7')
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts x/2 = y/2 followed by x = y', () => {
    expect(checkAlgebraStep('x/2 = y/2', 'x = y')).toEqual({ ok: true, issues: [] })
  })

  it('flags x/2 = y/2 followed by x = y + 1', () => {
    const result = checkAlgebraStep('x/2 = y/2', 'x = y + 1')
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts clearing M/2 + N/3 = 1 to 3M + 2N = 6', () => {
    expect(checkAlgebraStep('M/2 + N/3 = 1', '3M + 2N = 6')).toEqual({ ok: true, issues: [] })
  })

  it('flags clearing M/2 + N/3 = 1 to the wrong combination', () => {
    const result = checkAlgebraStep('M/2 + N/3 = 1', '3M + 2N = 5')
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('flags a false arithmetic line such as 2 + 2 = 5', () => {
    const result = checkEquation('2 + 2 = 5')
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts a true arithmetic line such as 2 + 2 = 4', () => {
    expect(checkEquation('2 + 2 = 4')).toEqual({ ok: true, issues: [] })
  })

  it('does not treat an unsolved algebra equation as a false identity', () => {
    expect(checkEquation('2x + 3 = 7')).toEqual({ ok: true, issues: [] })
  })
})
