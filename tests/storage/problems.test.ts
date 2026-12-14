import { describe, expect, it } from 'vitest'
import { loadProblems, saveProblems, type KeyValueStore, type SavedProblem } from '../../src/storage'

function memoryStore(): KeyValueStore {
  const values = new Map<string, string>()
  return {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => {
      values.set(key, value)
    },
  }
}

const problem: SavedProblem = {
  id: 'algebra-1',
  title: 'Distribute',
  updatedAt: '2026-12-14T22:00:00.000Z',
  steps: [
    {
      previous: '2(x - 3) = 4',
      next: '2x - 6 = 4',
      ok: true,
      detail: 'That step checks out.',
    },
  ],
}

describe('problem storage', () => {
  it('loads an empty store as an empty list', () => {
    expect(loadProblems(memoryStore())).toEqual([])
  })

  it('returns the same problems after save and load', () => {
    const store = memoryStore()
    saveProblems(store, [problem])
    expect(loadProblems(store)).toEqual([problem])
  })

  it('loads an unreadable value as an empty list', () => {
    const store = memoryStore()
    store.set('study-copilot.problems', 'not json')
    expect(loadProblems(store)).toEqual([])
  })
})
