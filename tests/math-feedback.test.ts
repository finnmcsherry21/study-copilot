import { describe, expect, it } from 'vitest'
import { checkHandwrittenMath } from '../src/main'
import type { RecognitionEngine } from '../src/recognition'
import type { Stroke } from '../src/shell'

function stroke(id: string, x: number, y: number, width: number, height: number): Stroke {
  return {
    id,
    color: '#1c1915',
    size: 8,
    points: [
      { x, y, t: 0, pressure: 0.5 },
      { x: x + width, y: y + height, t: 16, pressure: 0.5 },
    ],
  }
}

function stackedEquation(prefix: string, top: number): Stroke[] {
  return [0, 1, 2, 3, 4, 5].map((index) => stroke(`${prefix}${index}`, 30 + index * 36, top, 22, 40))
}

function engineFor(lines: Record<string, string>): RecognitionEngine {
  return {
    async recognize(strokes) {
      const top = Math.min(...strokes.flatMap((item) => item.points.map((point) => point.y)))
      const key = top < 80 ? 'first' : 'second'
      return { latex: lines[key] ?? '', elapsedMs: 4 }
    },
  }
}

describe('automatic handwritten math flags', () => {
  it('flags a recognized wrong second line without a manual check button', async () => {
    const strokes = [...stackedEquation('a', 40), ...stackedEquation('b', 110)]
    const result = await checkHandwrittenMath(
      strokes,
      engineFor({ first: '2x + 3 = 7', second: '2x = 10' }),
    )
    expect(result.status.state).toBe('broken')
    expect(result.marks).toHaveLength(1)
    expect(result.marks[0]?.y).toBeGreaterThan(90)
  })

  it('flags a lone false arithmetic line such as 2 + 2 = 5', async () => {
    const result = await checkHandwrittenMath(
      stackedEquation('n', 40),
      engineFor({ first: '2 + 2 = 5' }),
    )
    expect(result.status.state).toBe('broken')
    expect(result.marks).toHaveLength(1)
  })

  it('accepts a consistent recognized step and leaves the page unmarked', async () => {
    const strokes = [...stackedEquation('a', 40), ...stackedEquation('b', 110)]
    const result = await checkHandwrittenMath(
      strokes,
      engineFor({ first: '2x + 3 = 7', second: '2x = 4' }),
    )
    expect(result.status.state).toBe('correct')
    expect(result.marks).toEqual([])
  })
})
