import { describe, expect, it } from 'vitest'
import { recognizeMathLine, type RecognitionEngine } from '../../src/recognition'

const recognized: RecognitionEngine = {
  async recognize() {
    return { latex: '2 x + 4 = 10', elapsedMs: 42 }
  },
}

describe('handwriting recognition boundary', () => {
  it('returns a recognized math line from meaningful strokes', async () => {
    await expect(
      recognizeMathLine(
        [{ points: [{ x: 0, y: 0 }, { x: 18, y: 24 }, { x: 31, y: 5 }, { x: 48, y: 25 }] }],
        recognized,
      ),
    ).resolves.toEqual({ kind: 'recognized', latex: '2 x + 4 = 10', elapsedMs: 42 })
  })

  it('does not send an empty page to the model', async () => {
    await expect(recognizeMathLine([], recognized)).resolves.toEqual({
      kind: 'not-recognized',
      reason: 'empty-ink',
    })
  })

  it('rejects a tap before inference', async () => {
    await expect(
      recognizeMathLine([{ points: [{ x: 10, y: 10 }] }], recognized),
    ).resolves.toEqual({ kind: 'not-recognized', reason: 'too-little-ink' })
  })
})
