import type { KeyValueStore, SavedProblem, SavedStep } from './types'

const STORAGE_KEY = 'study-copilot.problems'

function isStep(value: unknown): value is SavedStep {
  if (!value || typeof value !== 'object') return false
  const step = value as SavedStep
  return (
    typeof step.previous === 'string' &&
    typeof step.next === 'string' &&
    typeof step.ok === 'boolean' &&
    typeof step.detail === 'string'
  )
}

function isProblem(value: unknown): value is SavedProblem {
  if (!value || typeof value !== 'object') return false
  const problem = value as SavedProblem
  return (
    typeof problem.id === 'string' &&
    typeof problem.title === 'string' &&
    typeof problem.updatedAt === 'string' &&
    Array.isArray(problem.steps) &&
    problem.steps.every(isStep)
  )
}

export function loadProblems(store: KeyValueStore): SavedProblem[] {
  const raw = store.get(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isProblem)
  } catch {
    return []
  }
}

export function saveProblems(store: KeyValueStore, problems: readonly SavedProblem[]): void {
  store.set(STORAGE_KEY, JSON.stringify(problems))
}

/** A store backed by the browser. Tests pass a memory store instead. */
export function browserStore(storage: Pick<Storage, 'getItem' | 'setItem'>): KeyValueStore {
  return {
    get: (key) => storage.getItem(key),
    set: (key, value) => {
      storage.setItem(key, value)
    },
  }
}
