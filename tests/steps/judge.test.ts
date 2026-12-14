import { describe, expect, it, vi } from 'vitest'
import { judgeStep, type LineChecker } from '../../src/steps'

function checker(overrides: Partial<LineChecker> = {}): LineChecker {
  return {
    checkAlgebra: vi.fn(() => ({ ok: true, issues: [] })),
    checkUnits: vi.fn(() => ({ ok: true, issues: [] })),
    ...overrides,
  }
}

describe('typed step entry', () => {
  it('rejects an empty previous line', () => {
    const algebra = checker()
    const result = judgeStep('   ', '2x = 10', algebra)
    expect(result.ok).toBe(false)
    expect(result.headline).toBe('Broken')
    expect(result.detail).toContain('Enter both lines')
    expect(algebra.checkAlgebra).not.toHaveBeenCalled()
  })

  it('rejects an empty new line', () => {
    const algebra = checker()
    const result = judgeStep('2x - 6 = 4', '', algebra)
    expect(result).toMatchObject({ ok: false, headline: 'Broken' })
    expect(algebra.checkAlgebra).not.toHaveBeenCalled()
    expect(algebra.checkUnits).not.toHaveBeenCalled()
  })

  it('shows a broken algebra step with the checker reason', () => {
    const algebra = checker({
      checkAlgebra: vi.fn(() => ({
        ok: false,
        issues: [{ kind: 'algebra', message: 'That step does not follow from the line above.' }],
      })),
    })
    const result = judgeStep('2x - 6 = 4', '2x = -2', algebra)
    expect(result).toEqual({
      ok: false,
      headline: 'Broken',
      detail: 'That step does not follow from the line above.',
    })
  })

  it('shows OK when the algebra checker accepts the step', () => {
    const result = judgeStep('2(x - 3) = 4', '2x - 6 = 4', checker())
    expect(result).toEqual({
      ok: true,
      headline: 'OK',
      detail: 'That step checks out.',
    })
  })

  it('shows a units mismatch on a new line with no equals sign', () => {
    const units = checker({
      checkUnits: vi.fn(() => ({
        ok: false,
        issues: [
          {
            kind: 'units',
            message: 'Those units do not match, so they cannot be added or subtracted.',
          },
        ],
      })),
    })
    const result = judgeStep('10 N + 2 N', '10 N + 2 m', units)
    expect(result.headline).toBe('Broken')
    expect(result.detail).toContain('units do not match')
    expect(units.checkAlgebra).not.toHaveBeenCalled()
    expect(units.checkUnits).toHaveBeenCalledWith('10 N + 2 m')
  })
})
