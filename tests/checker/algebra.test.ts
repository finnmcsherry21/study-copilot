import { describe, expect, it } from 'vitest'
import { checkAlgebraStep } from '../../src/checker'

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
})
