import type { AnnotationLayer, Mark, NewMark } from './types'

export function createAnnotationLayer(): AnnotationLayer {
  const marks: Mark[] = []
  let nextId = 1

  return {
    add(mark: NewMark) {
      const stored = { ...mark, id: `mark-${nextId}` } as Mark
      nextId += 1
      marks.push(stored)
      return { ...stored }
    },
    list() {
      return marks.map((mark) => ({ ...mark }))
    },
    clear() {
      marks.length = 0
    },
  }
}
