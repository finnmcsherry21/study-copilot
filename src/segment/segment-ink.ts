import type { InkLine, SegmentPoint, SegmentStroke } from './types'

interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

interface Measured {
  stroke: SegmentStroke
  bounds: Bounds
}

interface WorkingLine extends Bounds {
  strokeIds: string[]
}

function boundsOf(points: readonly SegmentPoint[]): Bounds | undefined {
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
  return { x: left, y: top, width: right - left, height: Math.max(bottom - top, 1) }
}

function centerY(bounds: Bounds): number {
  return bounds.y + bounds.height / 2
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 24
  const sorted = [...values].sort((left, right) => left - right)
  return sorted[Math.floor(sorted.length / 2)] ?? 24
}

function verticalGap(left: Bounds, right: Bounds): number {
  const overlap = Math.min(left.y + left.height, right.y + right.height) - Math.max(left.y, right.y)
  return overlap > 0 ? 0 : -overlap
}

function merge(line: WorkingLine, stroke: Bounds, id: string): void {
  const right = Math.max(line.x + line.width, stroke.x + stroke.width)
  const bottom = Math.max(line.y + line.height, stroke.y + stroke.height)
  line.x = Math.min(line.x, stroke.x)
  line.y = Math.min(line.y, stroke.y)
  line.width = right - line.x
  line.height = bottom - line.y
  line.strokeIds.push(id)
}

function sameBodyLine(line: WorkingLine, stroke: Bounds, typical: number): boolean {
  if (verticalGap(line, stroke) === 0) return true
  return Math.abs(centerY(stroke) - centerY(line)) <= typical * 0.62
}

function nearestLine(lines: readonly WorkingLine[], stroke: Bounds): WorkingLine | undefined {
  let best: WorkingLine | undefined
  let bestScore = Number.POSITIVE_INFINITY
  for (const line of lines) {
    const dx = stroke.x + stroke.width / 2 - (line.x + line.width / 2)
    const score = verticalGap(line, stroke) * 3 + Math.abs(centerY(stroke) - centerY(line)) + Math.abs(dx) * 0.02
    if (score < bestScore) {
      bestScore = score
      best = line
    }
  }
  return best
}

function readingOrder(ids: readonly string[], byId: ReadonlyMap<string, Measured>): string[] {
  return [...ids].sort((left, right) => {
    const a = byId.get(left)?.bounds
    const b = byId.get(right)?.bounds
    if (!a || !b) return 0
    return a.x - b.x || a.y - b.y
  })
}

/**
 * Groups nearby ink strokes into horizontal handwriting lines. Body glyphs
 * form the lines first so ordinary stacked iPad equations stay separate;
 * short marks such as equals bars, fraction bars, and superscripts then
 * attach to the nearest line. Recognition and correctness live elsewhere.
 */
export function segmentInk(strokes: readonly SegmentStroke[]): InkLine[] {
  const measured = strokes
    .map((stroke) => ({ stroke, bounds: boundsOf(stroke.points) }))
    .filter((item): item is Measured => item.bounds !== undefined)

  const typical = Math.max(
    18,
    median(measured.map((item) => item.bounds.height).filter((height) => height >= 10)),
  )
  const body = measured
    .filter((item) => item.bounds.height >= typical * 0.45)
    .sort((left, right) => centerY(left.bounds) - centerY(right.bounds) || left.bounds.x - right.bounds.x)
  const marks = measured
    .filter((item) => item.bounds.height < typical * 0.45)
    .sort((left, right) => centerY(left.bounds) - centerY(right.bounds) || left.bounds.x - right.bounds.x)

  const lines: WorkingLine[] = []
  const seeds = body.length > 0 ? body : marks
  for (const { stroke, bounds } of seeds) {
    const match = lines.find((line) => sameBodyLine(line, bounds, typical))
    if (match) {
      merge(match, bounds, stroke.id)
      continue
    }
    lines.push({ ...bounds, strokeIds: [stroke.id] })
  }

  if (body.length > 0) {
    for (const { stroke, bounds } of marks) {
      const match = nearestLine(lines, bounds)
      if (match) merge(match, bounds, stroke.id)
      else lines.push({ ...bounds, strokeIds: [stroke.id] })
    }
  }

  const byId = new Map(measured.map((item) => [item.stroke.id, item]))
  return lines
    .sort((left, right) => left.y - right.y || left.x - right.x)
    .map((line) => ({
      strokeIds: readingOrder(line.strokeIds, byId),
      x: line.x,
      y: line.y,
      width: line.width,
      height: line.height,
    }))
}
