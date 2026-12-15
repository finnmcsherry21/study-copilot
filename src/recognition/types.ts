export interface InkPoint {
  x: number
  y: number
}

export interface InkStroke {
  points: readonly InkPoint[]
  width?: number
}

export interface RecognizedMath {
  kind: 'recognized'
  latex: string
  elapsedMs: number
}

export interface NotRecognized {
  kind: 'not-recognized'
  reason: 'empty-ink' | 'too-little-ink' | 'no-math-found'
}

export type RecognitionOutcome = RecognizedMath | NotRecognized

export interface RecognitionEngine {
  /** Starts the local model download/session setup without recognizing ink. */
  warm?(): Promise<void>
  recognize(strokes: readonly InkStroke[]): Promise<{ latex: string; elapsedMs: number }>
}
