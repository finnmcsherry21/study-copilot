import {
  densifyStroke,
  NEATEN_GLYPHS,
  templateStrokes,
  type GlyphPoint,
  type GlyphStrokePoints,
  type NeatenGlyph,
} from './glyph-templates'

export const HIGH_GLYPH_CONFIDENCE = 0.8
export const GLYPH_CONFIDENCE_MARGIN = 0.035
export const BALANCED_GLYPH_CONFIDENCE = 0.72
export const BALANCED_GLYPH_MARGIN = 0.02
export const ALREADY_NEAT_DISTANCE = 0.02

export interface GlyphClassifyOptions {
  minConfidence?: number
  minMargin?: number
}

export interface GlyphInkStroke {
  id: string
  points: GlyphStrokePoints
  color?: string
  size?: number
}

export interface GlyphBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface ClassifiedGlyph {
  kind: 'classified'
  glyph: NeatenGlyph
  confidence: number
  alreadyNeat: boolean
  strokeIds: string[]
  bounds: GlyphBounds
}

export interface UnclassifiedGlyph {
  kind: 'unclassified'
  confidence: number
  strokeIds: string[]
  bounds: GlyphBounds
}

export type GlyphClassification = ClassifiedGlyph | UnclassifiedGlyph

interface MeasuredStroke {
  stroke: GlyphInkStroke
  bounds: GlyphBounds
}

const TEMPLATE_CACHE = new Map<NeatenGlyph, GlyphPoint[][]>()

export function boundsOfPoints(points: GlyphStrokePoints): GlyphBounds | undefined {
  const first = points[0]
  if (!first) return undefined
  let left = first.x
  let right = first.x
  let top = first.y
  let bottom = first.y
  for (const point of points.slice(1)) {
    left = Math.min(left, point.x)
    right = Math.max(right, point.x)
    top = Math.min(top, point.y)
    bottom = Math.max(bottom, point.y)
  }
  return {
    x: left,
    y: top,
    width: Math.max(right - left, 1e-6),
    height: Math.max(bottom - top, 1e-6),
  }
}

export function boundsOfStrokes(strokes: readonly GlyphInkStroke[]): GlyphBounds | undefined {
  const boxes = strokes
    .map((stroke) => boundsOfPoints(stroke.points))
    .filter((box): box is GlyphBounds => box !== undefined)
  const first = boxes[0]
  if (!first) return undefined
  let left = first.x
  let top = first.y
  let right = first.x + first.width
  let bottom = first.y + first.height
  for (const box of boxes.slice(1)) {
    left = Math.min(left, box.x)
    top = Math.min(top, box.y)
    right = Math.max(right, box.x + box.width)
    bottom = Math.max(bottom, box.y + box.height)
  }
  return {
    x: left,
    y: top,
    width: Math.max(right - left, 1e-6),
    height: Math.max(bottom - top, 1e-6),
  }
}

/**
 * Groups nearby strokes into candidate glyphs. Digits written side by side
 * stay separate; the bars of `=`, the cross of `t`, and the two strokes of
 * `x` stay together.
 */
export function groupGlyphStrokes(strokes: readonly GlyphInkStroke[]): GlyphInkStroke[][] {
  const measured = strokes
    .map((stroke) => ({ stroke, bounds: boundsOfPoints(stroke.points) }))
    .filter((item): item is MeasuredStroke => item.bounds !== undefined)
  if (measured.length === 0) return []

  const typical = Math.max(
    16,
    median(measured.map((item) => Math.max(item.bounds.width, item.bounds.height))),
  )
  const parent = measured.map((_, index) => index)
  const find = (index: number): number => {
    let current = index
    while (parent[current] !== current) {
      const next = parent[current]
      if (next === undefined) break
      parent[current] = parent[next] ?? next
      current = next
    }
    return current
  }
  const union = (left: number, right: number) => {
    const a = find(left)
    const b = find(right)
    if (a !== b) parent[a] = b
  }

  for (let i = 0; i < measured.length; i += 1) {
    for (let j = i + 1; j < measured.length; j += 1) {
      const left = measured[i]
      const right = measured[j]
      if (!left || !right) continue
      if (sameGlyph(left.bounds, right.bounds, typical)) union(i, j)
    }
  }

  const groups = new Map<number, GlyphInkStroke[]>()
  measured.forEach((item, index) => {
    const root = find(index)
    const group = groups.get(root) ?? []
    group.push(item.stroke)
    groups.set(root, group)
  })
  return [...groups.values()].map((group) =>
    [...group].sort((left, right) => {
      const a = boundsOfPoints(left.points)
      const b = boundsOfPoints(right.points)
      if (!a || !b) return 0
      return a.x - b.x || a.y - b.y
    }),
  )
}

export function classifyGlyph(
  strokes: readonly GlyphInkStroke[],
  options: GlyphClassifyOptions = {},
): GlyphClassification {
  const bounds = boundsOfStrokes(strokes)
  const strokeIds = strokes.map((stroke) => stroke.id)
  if (!bounds || strokes.length === 0) {
    return { kind: 'unclassified', confidence: 0, strokeIds, bounds: bounds ?? { x: 0, y: 0, width: 1, height: 1 } }
  }
  if (!hasMeaningfulInk(strokes, bounds)) {
    return { kind: 'unclassified', confidence: 0, strokeIds, bounds }
  }

  const flat = classifyFlatOperator(strokes, bounds, strokeIds)
  if (flat) return flat

  const sample = normalizeStrokes(strokes.map((stroke) => stroke.points))
  const ranked = NEATEN_GLYPHS.map((glyph) => ({
    glyph,
    distance: glyphDistance(sample, cachedTemplate(glyph)),
  })).sort((left, right) => left.distance - right.distance)

  const best = ranked[0]
  const second = ranked[1]
  if (!best) return { kind: 'unclassified', confidence: 0, strokeIds, bounds }

  const confidence = distanceToConfidence(best.distance)
  const runnerUp = second ? distanceToConfidence(second.distance) : 0
  const minConfidence = options.minConfidence ?? HIGH_GLYPH_CONFIDENCE
  const minMargin = options.minMargin ?? GLYPH_CONFIDENCE_MARGIN
  const clear = confidence >= minConfidence && confidence - runnerUp >= minMargin
  if (!clear) {
    return { kind: 'unclassified', confidence, strokeIds, bounds }
  }
  return {
    kind: 'classified',
    glyph: best.glyph,
    confidence,
    alreadyNeat: best.distance <= ALREADY_NEAT_DISTANCE,
    strokeIds,
    bounds,
  }
}

export function classifyGlyphGroups(
  strokes: readonly GlyphInkStroke[],
  options: GlyphClassifyOptions = {},
): GlyphClassification[] {
  return groupGlyphStrokes(strokes).map((group) => classifyGlyph(group, options))
}

function cachedTemplate(glyph: NeatenGlyph): GlyphPoint[][] {
  const cached = TEMPLATE_CACHE.get(glyph)
  if (cached) return cached
  const normalized = normalizeStrokes(templateStrokes(glyph))
  TEMPLATE_CACHE.set(glyph, normalized)
  return normalized
}

function hasMeaningfulInk(strokes: readonly GlyphInkStroke[], bounds: GlyphBounds): boolean {
  const span = Math.max(bounds.width, bounds.height)
  if (span < 8) return false
  return strokes.some((stroke) => stroke.points.length >= 2)
}

function classifyFlatOperator(
  strokes: readonly GlyphInkStroke[],
  bounds: GlyphBounds,
  strokeIds: string[],
): ClassifiedGlyph | undefined {
  if (strokes.length === 1 && isFlatBar(bounds)) {
    return {
      kind: 'classified',
      glyph: '-',
      confidence: 0.96,
      alreadyNeat: bounds.height <= Math.max(3, bounds.width * 0.08),
      strokeIds,
      bounds,
    }
  }
  if (strokes.length === 2) {
    const first = boundsOfPoints(strokes[0]?.points ?? [])
    const second = boundsOfPoints(strokes[1]?.points ?? [])
    if (!first || !second || !isFlatBar(first) || !isFlatBar(second)) return undefined
    const stacked = Math.abs(first.y + first.height / 2 - (second.y + second.height / 2)) >= Math.max(first.height, second.height, 4)
    if (!stacked) return undefined
    return {
      kind: 'classified',
      glyph: '=',
      confidence: 0.95,
      alreadyNeat: first.height <= 4 && second.height <= 4,
      strokeIds,
      bounds,
    }
  }
  return undefined
}

function isFlatBar(bounds: GlyphBounds): boolean {
  return bounds.width >= 12 && bounds.height <= Math.max(7, bounds.width * 0.28)
}

function sameGlyph(left: GlyphBounds, right: GlyphBounds, typical: number): boolean {
  const gapX = axisGap(left.x, left.x + left.width, right.x, right.x + right.width)
  const gapY = axisGap(left.y, left.y + left.height, right.y, right.y + right.height)
  const overlapX = overlap(left.x, left.x + left.width, right.x, right.x + right.width)
  const overlapY = overlap(left.y, left.y + left.height, right.y, right.y + right.height)
  if (overlapX > 0 && overlapY > 0) return true
  if (gapX <= typical * 0.22 && overlapY >= Math.min(left.height, right.height) * 0.25) return true
  if (gapY <= typical * 0.28 && overlapX >= Math.min(left.width, right.width) * 0.35) return true
  const centerDx = Math.abs(left.x + left.width / 2 - (right.x + right.width / 2))
  const centerDy = Math.abs(left.y + left.height / 2 - (right.y + right.height / 2))
  return centerDx <= typical * 0.42 && centerDy <= typical * 0.42
}

function axisGap(a0: number, a1: number, b0: number, b1: number): number {
  if (a1 < b0) return b0 - a1
  if (b1 < a0) return a0 - b1
  return 0
}

function overlap(a0: number, a1: number, b0: number, b1: number): number {
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0))
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 24
  const sorted = [...values].sort((left, right) => left - right)
  return sorted[Math.floor(sorted.length / 2)] ?? 24
}

function normalizeStrokes(strokes: readonly GlyphStrokePoints[]): GlyphPoint[][] {
  const bounds = boundsOfStrokes(strokes.map((points, index) => ({ id: String(index), points })))
  if (!bounds) return []
  const width = Math.max(bounds.width, 1e-6)
  const height = Math.max(bounds.height, 1e-6)
  return strokes.map((stroke) =>
    densifyStroke(
      stroke.map((point) => ({
        x: (point.x - bounds.x) / width,
        y: (point.y - bounds.y) / height,
      })),
    ),
  )
}

function glyphDistance(sample: readonly GlyphPoint[][], template: readonly GlyphPoint[][]): number {
  if (sample.length === 0 || template.length === 0) return 1
  const strokePenalty = Math.abs(sample.length - template.length) * 0.12
  const cloudA = sample.flat()
  const cloudB = template.flat()
  return chamfer(cloudA, cloudB) + strokePenalty
}

function chamfer(left: readonly GlyphPoint[], right: readonly GlyphPoint[]): number {
  if (left.length === 0 || right.length === 0) return 1
  return (meanNearest(left, right) + meanNearest(right, left)) / 2
}

function meanNearest(from: readonly GlyphPoint[], to: readonly GlyphPoint[]): number {
  let total = 0
  for (const point of from) {
    let best = Number.POSITIVE_INFINITY
    for (const other of to) {
      const distance = Math.hypot(point.x - other.x, point.y - other.y)
      if (distance < best) best = distance
    }
    total += best
  }
  return total / from.length
}

function distanceToConfidence(distance: number): number {
  return Math.max(0, Math.min(1, 1 - distance / 0.34))
}
