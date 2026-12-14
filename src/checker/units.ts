import { evaluate } from 'mathjs'
import type { CheckResult } from './types'

const UNITS_CHARACTERS = /^[\d\s.a-zA-Z+\-*/^()]+$/

function pass(): CheckResult {
  return { ok: true, issues: [] }
}

function fail(kind: 'units' | 'syntax', message: string): CheckResult {
  return { ok: false, issues: [{ kind, message }] }
}

/** Combine a quantity locally. `10 N + 2 m` is a units mismatch. */
export function checkUnits(expression: string): CheckResult {
  const trimmed = expression.trim()
  if (trimmed.length === 0 || !UNITS_CHARACTERS.test(trimmed)) {
    return fail('syntax', 'Enter a quantity with units, like 10 N + 2 N.')
  }
  try {
    evaluate(trimmed)
    return pass()
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (/units do not match/i.test(message)) {
      return fail(
        'units',
        'Those units do not match, so they cannot be added or subtracted.',
      )
    }
    return fail('syntax', 'Could not read that quantity. Use a form like 10 N + 2 N.')
  }
}
