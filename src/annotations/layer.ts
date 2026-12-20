import { paintMarks, redrawOverlay } from './paint'
import type { AnnotationLayer, Mark, NewMark, OverlayContext, OverlaySize } from './types'

function copyMark(mark: Mark): Mark {
  return { ...mark }
}

export function createAnnotationLayer(): AnnotationLayer {
  const marks: Mark[] = []
  let nextId = 1
  let paintedIds: string[] = []
  let dirty = false

  return {
    add(mark: NewMark) {
      const stored = { ...mark, id: `mark-${nextId}` } as Mark
      nextId += 1
      marks.push(stored)
      dirty = true
      return copyMark(stored)
    },
    list() {
      return marks.map(copyMark)
    },
    clear() {
      marks.length = 0
      dirty = true
    },
    paint(context: OverlayContext) {
      paintedIds = paintMarks(context, marks)
      dirty = false
    },
    redraw(context: OverlayContext, size?: OverlaySize) {
      paintedIds = redrawOverlay(context, marks, size)
      dirty = false
    },
    painted() {
      return [...paintedIds]
    },
    needsRedraw() {
      return dirty
    },
  }
}
