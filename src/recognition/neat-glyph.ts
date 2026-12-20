import { densifyStroke, templateStrokes, type GlyphPoint, type NeatenGlyph } from './glyph-templates'
import type { GlyphBounds } from './classify-glyph'

export interface NeatInkPoint {
  x: number
  y: number
  t: number
  pressure: number
}

export interface NeatInkStroke {
  points: NeatInkPoint[]
  color: string
  size: number
}

/**
 * Builds clean stroke geometry for a recognized glyph, stretched to the
 * original ink box and keeping the writer's color and thickness.
 */
export function neatGlyphInk(
  glyph: NeatenGlyph,
  bounds: GlyphBounds,
  ink: { color: string; size: number },
): NeatInkStroke[] {
  const width = Math.max(bounds.width, 1e-6)
  const height = Math.max(bounds.height, 1e-6)
  return templateStrokes(glyph).map((stroke) => {
    const dense = densifyStroke(stroke, 0.05)
    return {
      color: ink.color,
      size: ink.size,
      points: dense.map((point, index) => toInkPoint(point, bounds, width, height, index, dense.length)),
    }
  })
}

function toInkPoint(
  point: GlyphPoint,
  bounds: GlyphBounds,
  width: number,
  height: number,
  index: number,
  count: number,
): NeatInkPoint {
  const t = count <= 1 ? 0 : Math.round((index / (count - 1)) * 16 * Math.max(count - 1, 1))
  return {
    x: bounds.x + point.x * width,
    y: bounds.y + point.y * height,
    t,
    pressure: 0.55,
  }
}
