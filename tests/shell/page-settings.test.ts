import { describe, expect, it } from 'vitest'
import {
  SETTINGS_STORAGE_KEY,
  adaptedInkColor,
  defaultPageSettings,
  loadPageSettings,
  savePageSettings,
  type SettingsStore,
} from '../../src/shell'

function memoryStore(initial?: Record<string, string>): SettingsStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial ?? {}))
  return {
    data,
    get: (key) => data.get(key) ?? null,
    set: (key, value) => {
      data.set(key, value)
    },
  }
}

describe('page settings persistence', () => {
  it('loads defaults when the store is empty', () => {
    expect(loadPageSettings(memoryStore())).toEqual(defaultPageSettings())
  })

  it('writes settings and reads the same choices from a new store view', () => {
    const store = memoryStore()
    const next = {
      ...defaultPageSettings(),
      paperStyle: 'grid' as const,
      paperTone: 'dark' as const,
      paperSpacing: 'wide' as const,
      eraserSize: 'large' as const,
      smoothing: 'smooth' as const,
      autoMathCheck: false,
      multiFingerGestures: false,
    }
    savePageSettings(store, next)
    const reloaded = memoryStore({ [SETTINGS_STORAGE_KEY]: store.get(SETTINGS_STORAGE_KEY) ?? '' })
    expect(loadPageSettings(reloaded)).toEqual(next)
  })

  it('falls back to defaults when stored JSON is unreadable', () => {
    const store = memoryStore({ [SETTINGS_STORAGE_KEY]: '{not json' })
    expect(loadPageSettings(store)).toEqual(defaultPageSettings())
  })

  it('keeps default ink readable when the paper tone changes', () => {
    expect(adaptedInkColor('#1c1915', 'dark')).toBe('#f3efe6')
    expect(adaptedInkColor('#f3efe6', 'white')).toBe('#1c1915')
    expect(adaptedInkColor('#2457d6', 'dark')).toBe('#2457d6')
  })
})
