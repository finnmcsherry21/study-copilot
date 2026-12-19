import type { InkStroke, RecognitionEngine, RecognitionOutcome } from './types'

const minimumDistance = 12

export async function recognizeMathLine(
  strokes: readonly InkStroke[],
  engine: RecognitionEngine,
): Promise<RecognitionOutcome> {
  if (strokes.length === 0) return { kind: 'not-recognized', reason: 'empty-ink' }
  if (!hasMeaningfulInk(strokes)) return { kind: 'not-recognized', reason: 'too-little-ink' }

  const result = await engine.recognize(
    strokes.map((stroke) => ({
      points: stroke.points,
      width: stroke.width,
    })),
  )
  const latex = result.latex.trim()
  if (!latex) return { kind: 'not-recognized', reason: 'no-math-found' }

  return { kind: 'recognized', latex, elapsedMs: result.elapsedMs }
}

function hasMeaningfulInk(strokes: readonly InkStroke[]): boolean {
  return strokes.some((stroke) => {
    const first = stroke.points[0]
    const last = stroke.points.at(-1)
    if (!first || !last) return false
    return Math.hypot(last.x - first.x, last.y - first.y) >= minimumDistance || stroke.points.length >= 4
  })
}
