import { describe, expect, it } from 'vitest'
import {
  PROBLEMS_KEY,
  loadAutosavedProblems,
  recordCheckedStep,
  type AutosaveStore,
  type CheckedStep,
} from '../../src/autosave'

function memoryStore(backing = new Map<string, string>()): AutosaveStore {
  return {
    get: (key) => backing.get(key) ?? null,
    set: (key, value) => {
      backing.set(key, value)
    },
  }
}

const firstStep: CheckedStep = {
  previous: '2(x - 3) = 4',
  next: '2x - 6 = 4',
  ok: true,
  detail: 'That step checks out.',
}

const secondStep: CheckedStep = {
  previous: '2x - 6 = 4',
  next: '2x = -2',
  ok: false,
  detail: 'The right side should be 10.',
}

describe('session autosave', () => {
  it('writes the problem through the injected store on the first checked step', () => {
    const store = memoryStore()
    const saved = recordCheckedStep(store, {
      id: 'algebra-1',
      title: 'Distribute',
      step: firstStep,
      updatedAt: '2026-12-19T20:30:00.000Z',
    })

    expect(saved).toEqual({
      id: 'algebra-1',
      title: 'Distribute',
      updatedAt: '2026-12-19T20:30:00.000Z',
      steps: [firstStep],
    })
    expect(loadAutosavedProblems(store)).toEqual([saved])
    expect(store.get(PROBLEMS_KEY)).toBe(JSON.stringify([saved]))
  })

  it('updates the same problem when a second step is checked', () => {
    const store = memoryStore()
    recordCheckedStep(store, {
      id: 'algebra-1',
      title: 'Distribute',
      step: firstStep,
      updatedAt: '2026-12-19T20:30:00.000Z',
    })
    const updated = recordCheckedStep(store, {
      id: 'algebra-1',
      title: 'Distribute',
      step: secondStep,
      updatedAt: '2026-12-19T20:31:00.000Z',
    })

    const problems = loadAutosavedProblems(store)
    expect(problems).toHaveLength(1)
    expect(updated.steps).toEqual([firstStep, secondStep])
    expect(problems[0]).toEqual(updated)
    expect(problems[0]?.updatedAt).toBe('2026-12-19T20:31:00.000Z')
  })

  it('reads the same problem back after the store is re-created', () => {
    const backing = new Map<string, string>()
    const writer = memoryStore(backing)
    recordCheckedStep(writer, {
      id: 'algebra-1',
      title: 'Distribute',
      step: firstStep,
      updatedAt: '2026-12-19T20:30:00.000Z',
    })
    recordCheckedStep(writer, {
      id: 'algebra-1',
      title: 'Distribute',
      step: secondStep,
      updatedAt: '2026-12-19T20:31:00.000Z',
    })

    const reloaded = memoryStore(backing)
    expect(loadAutosavedProblems(reloaded)).toEqual([
      {
        id: 'algebra-1',
        title: 'Distribute',
        updatedAt: '2026-12-19T20:31:00.000Z',
        steps: [firstStep, secondStep],
      },
    ])
  })

  it('keeps a different problem as its own record', () => {
    const store = memoryStore()
    recordCheckedStep(store, {
      id: 'algebra-1',
      title: 'Distribute',
      step: firstStep,
      updatedAt: '2026-12-19T20:30:00.000Z',
    })
    recordCheckedStep(store, {
      id: 'algebra-2',
      title: 'Collect terms',
      step: secondStep,
      updatedAt: '2026-12-19T20:32:00.000Z',
    })

    expect(loadAutosavedProblems(store).map((problem) => problem.id)).toEqual([
      'algebra-2',
      'algebra-1',
    ])
  })

  it('loads an empty or unreadable store as an empty list', () => {
    expect(loadAutosavedProblems(memoryStore())).toEqual([])
    const store = memoryStore()
    store.set(PROBLEMS_KEY, 'not json')
    expect(loadAutosavedProblems(store)).toEqual([])
  })
})
