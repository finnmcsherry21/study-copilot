import { describe, expect, it } from 'vitest'
import { applySettingsPatch, defaultSettings } from '../../src/settings'

describe('settings', () => {
  it('starts with checking on and voice silent, and patches a copy', () => {
    const original = defaultSettings()
    const next = applySettingsPatch(original, {
      feedbackMode: 'voice',
      checks: { algebra: false },
    })

    expect(original.checks).toEqual({ algebra: true, units: true })
    expect(original.feedbackMode).toBe('silent')
    expect(original.annotationStyle).toBe('drawn')
    expect(next.checks).toEqual({ algebra: false, units: true })
    expect(next.feedbackMode).toBe('voice')
    expect(next.annotationStyle).toBe('drawn')
  })
})
