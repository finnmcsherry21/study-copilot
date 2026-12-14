export interface Point {
  x: number
  y: number
  /** Milliseconds since the start of this stroke. */
  t: number
}

export interface Stroke {
  id: string
  points: Point[]
}

export interface NotebookPage {
  id: string
  readonly strokes: readonly Stroke[]
}

export interface AppShell {
  readonly page: NotebookPage
  addStroke(points: readonly Point[]): Stroke
  onStrokeFinished(handler: (stroke: Stroke) => void): () => void
}
