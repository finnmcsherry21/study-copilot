import type {
  AutosaveStore,
  AutosavedProblem,
  CheckedStep,
  RecordCheckedStepInput,
} from './types'

/** Same key the on-device problem list already uses. Autosave does not invent a second format. */
export const PROBLEMS_KEY = 'study-copilot.problems'

function isStep(value: unknown): value is CheckedStep {
  if (!value || typeof value !== 'object') return false
  const step = value as CheckedStep
  return (
    typeof step.previous === 'string' &&
    typeof step.next === 'string' &&
    typeof step.ok === 'boolean' &&
    typeof step.detail === 'string'
  )
}

function isProblem(value: unknown): value is AutosavedProblem {
  if (!value || typeof value !== 'object') return false
  const problem = value as AutosavedProblem
  return (
    typeof problem.id === 'string' &&
    typeof problem.title === 'string' &&
    typeof problem.updatedAt === 'string' &&
    Array.isArray(problem.steps) &&
    problem.steps.every(isStep)
  )
}

function copyStep(step: CheckedStep): CheckedStep {
  return {
    previous: step.previous,
    next: step.next,
    ok: step.ok,
    detail: step.detail,
  }
}

function copyProblem(problem: AutosavedProblem): AutosavedProblem {
  return {
    id: problem.id,
    title: problem.title,
    updatedAt: problem.updatedAt,
    steps: problem.steps.map(copyStep),
  }
}

/** Read the saved problem list. An empty or unreadable store returns an empty list. */
export function loadAutosavedProblems(store: AutosaveStore): AutosavedProblem[] {
  const raw = store.get(PROBLEMS_KEY)
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isProblem).map(copyProblem)
  } catch {
    return []
  }
}

function writeProblems(store: AutosaveStore, problems: readonly AutosavedProblem[]): void {
  store.set(PROBLEMS_KEY, JSON.stringify(problems))
}

/**
 * Record one checked step. The first step creates the problem.
 * A later step with the same id updates that problem instead of adding a duplicate.
 */
export function recordCheckedStep(
  store: AutosaveStore,
  input: RecordCheckedStepInput,
): AutosavedProblem {
  const id = input.id.trim()
  const title = input.title.trim()
  if (id.length === 0) {
    throw new Error('A checked step needs a problem id.')
  }
  if (title.length === 0) {
    throw new Error('A checked step needs a problem title.')
  }
  if (input.step.previous.trim().length === 0 || input.step.next.trim().length === 0) {
    throw new Error('A checked step needs both lines.')
  }

  const problems = loadAutosavedProblems(store)
  const existing = problems.find((problem) => problem.id === id)
  const step = copyStep(input.step)
  let saved: AutosavedProblem

  if (existing) {
    existing.title = title
    existing.updatedAt = input.updatedAt
    existing.steps = [...existing.steps, step]
    saved = existing
  } else {
    saved = {
      id,
      title,
      updatedAt: input.updatedAt,
      steps: [step],
    }
    problems.unshift(saved)
  }

  writeProblems(store, problems)
  return copyProblem(saved)
}
