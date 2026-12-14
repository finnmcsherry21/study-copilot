import type { AppShell, Point, Stroke } from './types'

export function createShell(pageId = 'page-1'): AppShell {
  const strokes: Stroke[] = []
  const listeners = new Set<(stroke: Stroke) => void>()
  let nextId = 1

  return {
    page: {
      id: pageId,
      get strokes() {
        return strokes.map((stroke) => ({
          id: stroke.id,
          points: stroke.points.map((point) => ({ ...point })),
        }))
      },
    },
    addStroke(points: readonly Point[]) {
      const stroke: Stroke = {
        id: `stroke-${nextId}`,
        points: points.map((point) => ({ ...point })),
      }
      nextId += 1
      strokes.push(stroke)
      for (const listener of listeners) {
        listener({
          id: stroke.id,
          points: stroke.points.map((point) => ({ ...point })),
        })
      }
      return {
        id: stroke.id,
        points: stroke.points.map((point) => ({ ...point })),
      }
    },
    onStrokeFinished(handler) {
      listeners.add(handler)
      return () => {
        listeners.delete(handler)
      }
    },
  }
}
