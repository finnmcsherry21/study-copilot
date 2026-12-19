import { pressureOf } from './pointer-policy'
import type { AppShell, InputPoint, ReplacementStroke, Stroke, StrokeInk, StrokeOptions } from './types'

const DEFAULT_COLOR = '#1c1915'
const DEFAULT_SIZE = 8

interface HistoryEntry {
  added: Stroke[]
  removed: Stroke[]
}

function cloneStroke(stroke: Stroke): Stroke {
  return {
    id: stroke.id,
    color: stroke.color,
    size: stroke.size,
    points: stroke.points.map((point) => ({ ...point })),
  }
}

export function createShell(pageId = 'page-1'): AppShell {
  const strokes: Stroke[] = []
  const undoStack: HistoryEntry[] = []
  const redoStack: HistoryEntry[] = []
  const finished = new Set<(stroke: Stroke) => void>()
  const changed = new Set<() => void>()
  let nextId = 1

  const notifyChanged = () => {
    for (const handler of changed) handler()
  }

  const remember = (entry: HistoryEntry) => {
    undoStack.push(entry)
    redoStack.length = 0
  }

  return {
    page: {
      id: pageId,
      get strokes() {
        return strokes.map(cloneStroke)
      },
    },
    addStroke(points: readonly InputPoint[], ink?: StrokeInk, options?: StrokeOptions) {
      const stroke: Stroke = {
        id: `stroke-${nextId}`,
        color: ink?.color ?? DEFAULT_COLOR,
        size: ink?.size ?? DEFAULT_SIZE,
        points: points.map((point) => ({
          x: point.x,
          y: point.y,
          t: point.t,
          pressure: pressureOf(point.pressure),
        })),
      }
      nextId += 1
      strokes.push(stroke)
      if (options?.history !== false) remember({ added: [cloneStroke(stroke)], removed: [] })
      const copy = cloneStroke(stroke)
      for (const handler of finished) handler(cloneStroke(stroke))
      notifyChanged()
      return copy
    },
    undo() {
      const entry = undoStack.pop()
      if (!entry) return false
      for (const stroke of entry.added) {
        const index = strokes.findIndex((item) => item.id === stroke.id)
        if (index >= 0) strokes.splice(index, 1)
      }
      for (const stroke of entry.removed) strokes.push(cloneStroke(stroke))
      redoStack.push(entry)
      notifyChanged()
      return true
    },
    redo() {
      const entry = redoStack.pop()
      if (!entry) return false
      for (const stroke of entry.removed) {
        const index = strokes.findIndex((item) => item.id === stroke.id)
        if (index >= 0) strokes.splice(index, 1)
      }
      for (const stroke of entry.added) strokes.push(cloneStroke(stroke))
      undoStack.push(entry)
      notifyChanged()
      return true
    },
    clear() {
      if (strokes.length === 0) return
      remember({ added: [], removed: strokes.map(cloneStroke) })
      strokes.length = 0
      notifyChanged()
    },
    removeStrokes(ids: readonly string[]) {
      const removed: Stroke[] = []
      for (const id of ids) {
        const index = strokes.findIndex((stroke) => stroke.id === id)
        if (index < 0) continue
        const [stroke] = strokes.splice(index, 1)
        if (stroke) removed.push(cloneStroke(stroke))
      }
      if (removed.length === 0) return
      remember({ added: [], removed })
      notifyChanged()
    },
    replaceStrokes(ids: readonly string[], replacements: readonly ReplacementStroke[]) {
      const idSet = new Set(ids)
      const removed: Stroke[] = []
      let insertAt = strokes.length
      strokes.forEach((stroke, index) => {
        if (!idSet.has(stroke.id)) return
        if (removed.length === 0) insertAt = index
        removed.push(cloneStroke(stroke))
      })
      if (removed.length === 0 || replacements.length === 0) return []
      const kept = strokes.filter((stroke) => !idSet.has(stroke.id))
      const added = replacements.map((replacement) => {
        const stroke: Stroke = {
          id: `stroke-${nextId}`,
          color: replacement.color,
          size: replacement.size,
          points: replacement.points.map((point) => ({
            x: point.x,
            y: point.y,
            t: point.t,
            pressure: pressureOf(point.pressure),
          })),
        }
        nextId += 1
        return stroke
      })
      kept.splice(Math.min(insertAt, kept.length), 0, ...added)
      strokes.length = 0
      strokes.push(...kept)
      remember({ added: added.map(cloneStroke), removed })
      notifyChanged()
      return added.map(cloneStroke)
    },
    onStrokeFinished(handler) {
      finished.add(handler)
      return () => {
        finished.delete(handler)
      }
    },
    onPageChanged(handler) {
      changed.add(handler)
      return () => {
        changed.delete(handler)
      }
    },
  }
}
