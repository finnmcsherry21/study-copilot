import type { LineChecker, StepVerdict } from './types'

const EMPTY_MESSAGE =
  'Enter both lines. The previous line is the work you already had, and the new line is the step you just wrote.'

const OK_DETAIL = 'That step checks out.'

function verdict(ok: boolean, detail: string): StepVerdict {
  return {
    ok,
    headline: ok ? 'OK' : 'Broken',
    detail,
  }
}

/**
 * Compare the line the student already had with the line they just wrote.
 * A new line with no equals sign is checked as a quantity, so a units
 * mismatch such as `10 N + 2 m` is reported on its own.
 */
export function judgeStep(previous: string, next: string, checker: LineChecker): StepVerdict {
  const prior = previous.trim()
  const current = next.trim()
  if (prior.length === 0 || current.length === 0) {
    return verdict(false, EMPTY_MESSAGE)
  }
  const checked = current.includes('=')
    ? checker.checkAlgebra(prior, current)
    : checker.checkUnits(current)
  if (checked.ok) return verdict(true, OK_DETAIL)
  const detail = checked.issues
    .map((issue) => issue.message.trim())
    .filter((message) => message.length > 0)
    .join(' ')
  return verdict(false, detail.length > 0 ? detail : 'That step does not check out.')
}
