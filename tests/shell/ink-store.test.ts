import { describe, expect, it } from 'vitest'
import { createShell, loadInk, saveInk, type InkStore } from '../../src/shell'

function memoryStore(): InkStore & { raw: Map<string, string> } {
  const raw = new Map<string, string>()
  return {
    raw,
    get: (key) => raw.get(key) ?? null,
    set: (key, value) => {
      raw.set(key, value)
    },
  }
}

describe('ink store', () => {
  it('round-trips strokes and ignores a bad payload', () => {
    const shell = createShell()
    shell.addStroke(
      [
        { x: 1, y: 2, t: 0, pressure: 0.7 },
        { x: 4, y: 5, t: 12, pressure: 0.4 },
      ],
      { color: '#2457d6', size: 14 },
    )
    const store = memoryStore()
    saveInk(store, shell.page.strokes)
    expect(loadInk(store)).toEqual([
      {
        color: '#2457d6',
        size: 14,
        points: [
          { x: 1, y: 2, t: 0, pressure: 0.7 },
          { x: 4, y: 5, t: 12, pressure: 0.4 },
        ],
      },
    ])

    store.set('study-copilot.ink', '{')
    expect(loadInk(store)).toEqual([])
  })
})
