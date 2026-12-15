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
})
