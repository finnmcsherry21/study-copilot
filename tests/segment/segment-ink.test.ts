import { describe, expect, it } from 'vitest'
import { segmentInk } from '../../src/segment'

describe('segmentInk', () => {
  it('returns no lines for an empty page', () => {
    expect(segmentInk([])).toEqual([])
  })

  it('groups side-by-side strokes and separates stacked handwriting lines', () => {
    const lines = segmentInk([
      { id: 'one', points: [{ x: 10, y: 20 }, { x: 20, y: 20 }] },
      { id: 'two', points: [{ x: 28, y: 16 }, { x: 36, y: 29 }] },
      { id: 'three', points: [{ x: 10, y: 100 }, { x: 20, y: 100 }] },
      { id: 'four', points: [{ x: 28, y: 96 }, { x: 36, y: 109 }] },
    ])

    expect(lines).toHaveLength(2)
    expect(lines[0]?.strokeIds).toEqual(['one', 'two'])
    expect(lines[1]?.strokeIds).toEqual(['three', 'four'])
  })

  it('keeps normal iPad-spaced equation steps separate for automatic checking', () => {
    const lines = segmentInk([
      { id: 'first-left', points: [{ x: 12, y: 18 }, { x: 28, y: 32 }] },
      { id: 'first-right', points: [{ x: 42, y: 18 }, { x: 76, y: 31 }] },
      { id: 'second-left', points: [{ x: 12, y: 56 }, { x: 28, y: 70 }] },
      { id: 'second-right', points: [{ x: 42, y: 56 }, { x: 76, y: 69 }] },
    ])

    expect(lines).toHaveLength(2)
    expect(lines.map((line) => new Set(line.strokeIds))).toEqual([
      new Set(['first-left', 'first-right']),
      new Set(['second-left', 'second-right']),
    ])
  })
})
