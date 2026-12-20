export { createShell } from './create-shell'
export { createDeferredSaver } from './deferred-save'
export type { DeferredSaver } from './deferred-save'
export { INK_STORAGE_KEY, loadInk, saveInk } from './ink-store'
export type { InkStore } from './ink-store'
export { mountNotebookCanvas } from './mount-notebook-canvas'
export type { CanvasControls, CanvasFeedbackMark } from './mount-notebook-canvas'
export { mountStudyPage } from './mount-study-page'
export type { MathCheckStatus, StudyPage, StudyPageOptions } from './mount-study-page'
export {
  SETTINGS_STORAGE_KEY,
  adaptedInkColor,
  browserSettingsStore,
  defaultPageSettings,
  loadPageSettings,
  savePageSettings,
} from './page-settings'
export type { PageSettings, SettingsStore } from './page-settings'
export { drawsInk, pressureOf, tapGesture } from './pointer-policy'
export type {
  AppShell,
  InputPoint,
  NotebookPage,
  Point,
  ReplacementStroke,
  Stroke,
  StrokeInk,
  StrokeOptions,
} from './types'
