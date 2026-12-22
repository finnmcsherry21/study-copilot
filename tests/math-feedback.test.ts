import { describe, expect, it } from 'vitest'
import { checkAlgebraStep } from '../src/checker'
import { recognizeMathLine, type RecognitionEngine } from '../src/recognition'
import { segmentInk } from '../src/segment'

describe('automatic handwritten wrong-step flow', () => {
  it('recognizes two normally spaced lines and flags a wrong lower algebra step', async () => {
    const strokes = [
      { id: 'first', points: [{ x: 12, y: 18 }, { x: 50, y: 31 }, { x: 84, y: 19 }] },
      { id: 'second', points: [{ x: 12, y: 56 }, { x: 50, y: 69 }, { x: 84, y: 57 }] },
    ]
    const lines = segmentInk(strokes)
    expect(lines).toHaveLength(2)

    let call = 0
    const engine: RecognitionEngine = {
      async recognize() {
        call += 1
        return { latex: call === 1 ? '2x-6=4' : '2x=-2', elapsedMs: 1 }
      },
    }
    const first = await recognizeMathLine([strokes[0]!], engine)
    const second = await recognizeMathLine([strokes[1]!], engine)
    expect(first.kind).toBe('recognized')
    expect(second.kind).toBe('recognized')
    if (first.kind !== 'recognized' || second.kind !== 'recognized') return

    const verdict = checkAlgebraStep(first.latex, second.latex)
    expect(verdict.ok).toBe(false)
    expect(verdict.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })
})
