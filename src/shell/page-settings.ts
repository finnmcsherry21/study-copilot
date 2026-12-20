export const SETTINGS_STORAGE_KEY = 'study-copilot.settings'

export const DEFAULT_DARK_INK = '#1c1915'
export const DEFAULT_LIGHT_INK = '#f3efe6'

export type PaperStyle = 'blank' | 'lined' | 'grid' | 'dot'
export type PaperTone = 'white' | 'cream' | 'dark'
export type PaperSpacing = 'tight' | 'normal' | 'wide'
export type StrokeResponse = 'natural' | 'uniform'
export type SmoothingLevel = 'crisp' | 'balanced' | 'smooth'
export type EraserSize = 'small' | 'medium' | 'large'
export type NeatenDelay = 'fast' | 'normal' | 'relaxed'
export type NeatenStrictness = 'conservative' | 'balanced'

export interface PageSettings {
  paperStyle: PaperStyle
  paperTone: PaperTone
  paperSpacing: PaperSpacing
  fingerDraw: boolean
  strokeResponse: StrokeResponse
  smoothing: SmoothingLevel
  eraserSize: EraserSize
  autoNeaten: boolean
  neatenDelay: NeatenDelay
  neatenStrictness: NeatenStrictness
  autoMathCheck: boolean
  multiFingerGestures: boolean
}

export interface SettingsStore {
  get(key: string): string | null
  set(key: string, value: string): void
}

export interface StrokeRenderOptions {
  thinning: number
  smoothing: number
  streamline: number
  simulatePressure: boolean
}

const PAPER_STYLES = new Set<PaperStyle>(['blank', 'lined', 'grid', 'dot'])
const PAPER_TONES = new Set<PaperTone>(['white', 'cream', 'dark'])
const PAPER_SPACINGS = new Set<PaperSpacing>(['tight', 'normal', 'wide'])
const STROKE_RESPONSES = new Set<StrokeResponse>(['natural', 'uniform'])
const SMOOTHING_LEVELS = new Set<SmoothingLevel>(['crisp', 'balanced', 'smooth'])
const ERASER_SIZES = new Set<EraserSize>(['small', 'medium', 'large'])
const NEATEN_DELAYS = new Set<NeatenDelay>(['fast', 'normal', 'relaxed'])
const NEATEN_STRICTNESS = new Set<NeatenStrictness>(['conservative', 'balanced'])

export function defaultPageSettings(): PageSettings {
  return {
    paperStyle: 'blank',
    paperTone: 'white',
    paperSpacing: 'normal',
    fingerDraw: false,
    strokeResponse: 'natural',
    smoothing: 'balanced',
    eraserSize: 'medium',
    autoNeaten: true,
    neatenDelay: 'normal',
    neatenStrictness: 'conservative',
    autoMathCheck: true,
    multiFingerGestures: true,
  }
}

export function paperSpacingPx(spacing: PaperSpacing): number {
  if (spacing === 'tight') return 22
  if (spacing === 'wide') return 44
  return 32
}

export function eraserRadiusPx(size: EraserSize): number {
  if (size === 'small') return 10
  if (size === 'large') return 28
  return 18
}

export function neatenDelayMs(delay: NeatenDelay): number {
  if (delay === 'fast') return 350
  if (delay === 'relaxed') return 900
  return 500
}

export function paperFill(tone: PaperTone): string {
  if (tone === 'cream') return '#f6f0e4'
  if (tone === 'dark') return '#1f1c18'
  return '#ffffff'
}

export function paperRule(tone: PaperTone): string {
  if (tone === 'dark') return 'rgb(243 239 230 / 0.16)'
  if (tone === 'cream') return 'rgb(92 74 48 / 0.18)'
  return 'rgb(28 25 21 / 0.12)'
}

export function strokeRenderOptions(
  settings: Pick<PageSettings, 'strokeResponse' | 'smoothing'>,
  pressuresAreSimulated: boolean,
): StrokeRenderOptions {
  const smoothing =
    settings.smoothing === 'crisp' ? 0.22 : settings.smoothing === 'smooth' ? 0.78 : 0.5
  const streamline =
    settings.smoothing === 'crisp' ? 0.18 : settings.smoothing === 'smooth' ? 0.64 : 0.4
  if (settings.strokeResponse === 'uniform') {
    return { thinning: 0, smoothing, streamline, simulatePressure: false }
  }
  return { thinning: 0.55, smoothing, streamline, simulatePressure: pressuresAreSimulated }
}

export function adaptedInkColor(current: string, tone: PaperTone): string {
  if (tone === 'dark' && current === DEFAULT_DARK_INK) return DEFAULT_LIGHT_INK
  if (tone !== 'dark' && current === DEFAULT_LIGHT_INK) return DEFAULT_DARK_INK
  return current
}

export function browserSettingsStore(): SettingsStore | undefined {
  try {
    if (typeof localStorage === 'undefined') return undefined
    return {
      get: (key) => localStorage.getItem(key),
      set: (key, value) => {
        localStorage.setItem(key, value)
      },
    }
  } catch {
    return undefined
  }
}

export function loadPageSettings(store: SettingsStore | undefined): PageSettings {
  const defaults = defaultPageSettings()
  if (!store) return defaults
  const raw = store.get(SETTINGS_STORAGE_KEY)
  if (!raw) return defaults
  try {
    return normalizePageSettings(JSON.parse(raw) as unknown, defaults)
  } catch {
    return defaults
  }
}

export function savePageSettings(store: SettingsStore | undefined, settings: PageSettings): void {
  if (!store) return
  store.set(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
}

export function patchPageSettings(current: PageSettings, patch: Partial<PageSettings>): PageSettings {
  return normalizePageSettings({ ...current, ...patch }, current)
}

function normalizePageSettings(value: unknown, fallback: PageSettings): PageSettings {
  if (!value || typeof value !== 'object') return { ...fallback }
  const input = value as Partial<PageSettings>
  return {
    paperStyle: pick(input.paperStyle, PAPER_STYLES, fallback.paperStyle),
    paperTone: pick(input.paperTone, PAPER_TONES, fallback.paperTone),
    paperSpacing: pick(input.paperSpacing, PAPER_SPACINGS, fallback.paperSpacing),
    fingerDraw: typeof input.fingerDraw === 'boolean' ? input.fingerDraw : fallback.fingerDraw,
    strokeResponse: pick(input.strokeResponse, STROKE_RESPONSES, fallback.strokeResponse),
    smoothing: pick(input.smoothing, SMOOTHING_LEVELS, fallback.smoothing),
    eraserSize: pick(input.eraserSize, ERASER_SIZES, fallback.eraserSize),
    autoNeaten: typeof input.autoNeaten === 'boolean' ? input.autoNeaten : fallback.autoNeaten,
    neatenDelay: pick(input.neatenDelay, NEATEN_DELAYS, fallback.neatenDelay),
    neatenStrictness: pick(input.neatenStrictness, NEATEN_STRICTNESS, fallback.neatenStrictness),
    autoMathCheck:
      typeof input.autoMathCheck === 'boolean' ? input.autoMathCheck : fallback.autoMathCheck,
    multiFingerGestures:
      typeof input.multiFingerGestures === 'boolean'
        ? input.multiFingerGestures
        : fallback.multiFingerGestures,
  }
}

function pick<T extends string>(value: unknown, allowed: ReadonlySet<T>, fallback: T): T {
  return typeof value === 'string' && allowed.has(value as T) ? (value as T) : fallback
}
