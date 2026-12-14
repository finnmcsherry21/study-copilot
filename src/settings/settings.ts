import type { CopilotSettings, SettingsPatch } from './types'

export function defaultSettings(): CopilotSettings {
  return {
    checks: {
      algebra: true,
      units: true,
    },
    feedbackMode: 'silent',
    annotationStyle: 'drawn',
  }
}

export function applySettingsPatch(
  current: CopilotSettings,
  patch: SettingsPatch,
): CopilotSettings {
  return {
    checks: {
      ...current.checks,
      ...patch.checks,
    },
    feedbackMode: patch.feedbackMode ?? current.feedbackMode,
    annotationStyle: patch.annotationStyle ?? current.annotationStyle,
  }
}
