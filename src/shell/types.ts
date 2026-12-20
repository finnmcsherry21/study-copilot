export interface Point {
  x: number
  y: number
  /** Milliseconds since the start of this stroke. */
  t: number
  /**
   * Pointer pressure from 0 to 1. A missing, zero, or unsupported reading
   * is stored as 0.5.
   */
  pressure: number
}

/** A point from a pointer event before pressure is normalized. */
export interface InputPoint {
  x: number
  y: number
  t: number
  pressure?: number
}

export interface StrokeInk {
  color?: string
  size?: number
}

export interface StrokeOptions {
  /** When false, the stroke is restored and does not become an undo step. */
  history?: boolean
}

export interface Stroke {
  id: string
  points: Point[]
  color: string
  size: number
}

export interface NotebookPage {
  id: string
  readonly strokes: readonly Stroke[]
}

export interface ReplacementStroke {
  points: readonly InputPoint[]
  color: string
  size: number
}

export interface AppShell {
  readonly page: NotebookPage
  addStroke(points: readonly InputPoint[], ink?: StrokeInk, options?: StrokeOptions): Stroke
  undo(): boolean
  redo(): boolean
  clear(): void
  removeStrokes(ids: readonly string[]): void
  /**
   * Replaces the named strokes with new ink as one undo step. Undo restores
   * the original strokes; a later undo removes those original strokes.
   */
  replaceStrokes(ids: readonly string[], replacements: readonly ReplacementStroke[]): Stroke[]
  onStrokeFinished(handler: (stroke: Stroke) => void): () => void
  onPageChanged(handler: () => void): () => void
}
