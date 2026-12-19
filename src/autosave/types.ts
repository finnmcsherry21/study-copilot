/** Injected key-value store. Tests pass a memory store; the page can pass the same adapter storage already uses. */
export interface AutosaveStore {
  get(key: string): string | null
  set(key: string, value: string): void
}

/** One checked step, matching the saved-step shape already used on the device. */
export interface CheckedStep {
  previous: string
  next: string
  ok: boolean
  detail: string
}

/** One saved problem, matching the saved-problem shape already used on the device. */
export interface AutosavedProblem {
  id: string
  title: string
  updatedAt: string
  steps: CheckedStep[]
}

export interface RecordCheckedStepInput {
  id: string
  title: string
  step: CheckedStep
  /** ISO timestamp supplied by the caller so tests do not read the clock. */
  updatedAt: string
}
