import { describe, expect, it } from 'vitest'
import {
  classifyGlyph,
  classifyGlyphGroups,
  groupGlyphStrokes,
  neatGlyphInk,
  templateStrokes,
  NEATEN_GLYPHS,
  type GlyphInkStroke,
  type NeatenGlyph,
} from '../../src/recognition'

function placed(
  glyph: NeatenGlyph,
  box: { x: number; y: number; width: number; height: number },
  jitter = 0,
): GlyphInkStroke[] {
  return templateStrokes(glyph).map((stroke, index) => ({
    id: `${glyph}-${index}`,
    color: '#2457d6',
    size: 12,
    points: stroke.map((point, pointIndex) => ({
      x: box.x + point.x * box.width + Math.sin(pointIndex + index) * jitter,
      y: box.y + point.y * box.height + Math.cos(pointIndex + index) * jitter,
    })),
  }))
}

describe('local glyph classifier', () => {
  it('recognizes every supported digit, letter, and operator from neat strokes', () => {
    for (const glyph of NEATEN_GLYPHS) {
      const result = classifyGlyph(placed(glyph, { x: 40, y: 50, width: 36, height: 48 }))
      expect(result.kind, glyph).toBe('classified')
      if (result.kind !== 'classified') continue
      expect(result.glyph).toBe(glyph)
      expect(result.alreadyNeat).toBe(true)
    }
  })

  it('still recognizes slightly messy handwriting of a digit and a letter', () => {
    const eight = classifyGlyph(placed('8', { x: 20, y: 20, width: 40, height: 52 }, 1.4))
    expect(eight.kind).toBe('classified')
    if (eight.kind === 'classified') expect(eight.glyph).toBe('8')

    const letter = classifyGlyph(placed('x', { x: 80, y: 24, width: 34, height: 44 }, 1.2))
    expect(letter.kind).toBe('classified')
    if (letter.kind === 'classified') expect(letter.glyph).toBe('x')
  })

  it('lets a lower confidence floor classify a glyph that conservative mode rejects', () => {
    const messy = placed('8', { x: 20, y: 20, width: 40, height: 52 }, 3.6)
    const conservative = classifyGlyph(messy, { minConfidence: 0.99, minMargin: 0.2 })
    const balanced = classifyGlyph(messy, { minConfidence: 0.2, minMargin: 0 })
    expect(conservative.kind).toBe('unclassified')
    expect(balanced.kind).toBe('classified')
  })

  it('leaves a scribble unclassified so messy ink is not rewritten', () => {
    const scribble: GlyphInkStroke[] = [
      {
        id: 'scribble',
        points: [
          { x: 10, y: 10 },
          { x: 18, y: 40 },
          { x: 12, y: 22 },
          { x: 44, y: 18 },
          { x: 16, y: 36 },
          { x: 40, y: 42 },
          { x: 14, y: 14 },
        ],
      },
    ]
    expect(classifyGlyph(scribble).kind).toBe('unclassified')
  })

  it('groups the two strokes of x and keeps neighboring digits apart', () => {
    const strokes = [
      ...placed('x', { x: 10, y: 10, width: 30, height: 40 }),
      ...placed('2', { x: 70, y: 12, width: 28, height: 40 }),
      ...placed('3', { x: 112, y: 12, width: 28, height: 40 }),
    ]
    const groups = groupGlyphStrokes(strokes)
    expect(groups).toHaveLength(3)
    const classified = classifyGlyphGroups(strokes)
    expect(classified.map((item) => (item.kind === 'classified' ? item.glyph : '?'))).toEqual(['x', '2', '3'])
  })

  it('builds neat strokes that keep the original box, color, and thickness', () => {
    const bounds = { x: 100, y: 80, width: 30, height: 44 }
    const neat = neatGlyphInk('5', bounds, { color: '#d23b3b', size: 14 })
    expect(neat.length).toBeGreaterThan(0)
    expect(neat[0]?.color).toBe('#d23b3b')
    expect(neat[0]?.size).toBe(14)
    const xs = neat.flatMap((stroke) => stroke.points.map((point) => point.x))
    const ys = neat.flatMap((stroke) => stroke.points.map((point) => point.y))
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(bounds.x - 0.01)
    expect(Math.max(...xs)).toBeLessThanOrEqual(bounds.x + bounds.width + 0.01)
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(bounds.y - 0.01)
    expect(Math.max(...ys)).toBeLessThanOrEqual(bounds.y + bounds.height + 0.01)
  })
})
