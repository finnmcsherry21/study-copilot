import { describe, expect, it } from 'vitest'
import { checkUnits } from '../../src/checker'

describe('units checker', () => {
  it('flags 10 N + 2 m', () => {
    const result = checkUnits('10 N + 2 m')
    expect(result.ok).toBe(false)
    expect(result.issues.some((issue) => issue.kind === 'units')).toBe(true)
  })

  it('accepts 10 N + 2 N', () => {
    expect(checkUnits('10 N + 2 N')).toEqual({ ok: true, issues: [] })
  })
})
