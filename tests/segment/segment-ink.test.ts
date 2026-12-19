import { describe, expect, it } from 'vitest'
import { segmentInk } from '../../src/segment'

function glyph(id: string, x: number, y: number, width: number, height: number) {
  return {
    id,
    points: [
      { x, y },
      { x: x + width, y: y + height },
      { x: x + width / 2, y: y + height / 2 },
    ],
  }
}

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

  it('splits ordinary stacked iPad equations even when the gap is modest', () => {
    const strokes = []
    for (const [line, top] of [
      [0, 40],
      [1, 96],
    ] as const) {
      for (let index = 0; index < 6; index += 1) {
        strokes.push(glyph(`L${line}g${index}`, 30 + index * 36, top, 22, 40))
      }
    }

    const lines = segmentInk(strokes)
    expect(lines).toHaveLength(2)
    expect(lines[0]?.strokeIds).toHaveLength(6)
    expect(lines[1]?.strokeIds).toHaveLength(6)
  })

  it('keeps a superscript and an equals bar on their equation line', () => {
    const lines = segmentInk([
      glyph('x', 30, 40, 24, 40),
      glyph('sup', 56, 22, 12, 16),
      glyph('plus', 80, 50, 18, 18),
      glyph('1', 110, 40, 16, 40),
      { id: 'eq', points: [{ x: 140, y: 54 }, { x: 162, y: 54 }] },
      glyph('4', 176, 40, 20, 40),
      glyph('x2', 30, 120, 24, 40),
      { id: 'eq2', points: [{ x: 70, y: 134 }, { x: 92, y: 134 }] },
      glyph('3', 110, 120, 20, 40),
    ])

    expect(lines).toHaveLength(2)
    expect(lines[0]?.strokeIds).toEqual(['x', 'sup', 'plus', '1', 'eq', '4'])
    expect(lines[1]?.strokeIds).toEqual(['x2', 'eq2', '3'])
  })
})
