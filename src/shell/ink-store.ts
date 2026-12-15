import type { Stroke } from './types'

export const INK_STORAGE_KEY = 'study-copilot.ink'

export interface InkStore {
  get(key: string): string | null
  set(key: string, value: string): void
}

interface StoredStroke {
  color: string
  size: number
  points: Stroke['points']
}

function isPoint(value: unknown): value is Stroke['points'][number] {
  if (!value || typeof value !== 'object') return false
  const point = value as Stroke['points'][number]
  return (
    typeof point.x === 'number' &&
    typeof point.y === 'number' &&
    typeof point.t === 'number' &&
    typeof point.pressure === 'number'
  )
}

function isStored(value: unknown): value is StoredStroke {
  if (!value || typeof value !== 'object') return false
  const stroke = value as StoredStroke
  return (
    typeof stroke.color === 'string' &&
    typeof stroke.size === 'number' &&
    Array.isArray(stroke.points) &&
    stroke.points.every(isPoint)
  )
}

export function loadInk(store: InkStore): StoredStroke[] {
  const raw = store.get(INK_STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isStored)
  } catch {
    return []
  }
}

export function saveInk(store: InkStore, strokes: readonly Stroke[]): void {
  const payload: StoredStroke[] = strokes.map((stroke) => ({
    color: stroke.color,
    size: stroke.size,
    points: stroke.points.map((point) => ({ ...point })),
  }))
  store.set(INK_STORAGE_KEY, JSON.stringify(payload))
}
