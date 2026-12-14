export interface StepIssue {
  kind: 'algebra' | 'units' | 'syntax' | 'empty'
  message: string
}

export interface StepVerdict {
  ok: boolean
  /** Short label a student can see at a glance. */
  headline: 'OK' | 'Broken'
  /** The checker's reason, or the reason the lines could not be checked. */
  detail: string
}

export interface CheckedLine {
  ok: boolean
  issues: { kind: string; message: string }[]
}

/** Passed in by the page. This folder does not import the checker. */
export interface LineChecker {
  checkAlgebra: (previous: string, next: string) => CheckedLine
  checkUnits: (expression: string) => CheckedLine
}
