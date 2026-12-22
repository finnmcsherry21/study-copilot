import type { InkLine, SegmentPoint, SegmentStroke } from './types'

interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

interface WorkingLine extends Bounds {
  strokeIds: string[]
}

// iPad handwriting often uses 36–48 CSS pixels between equation baselines.
// The older 32px tolerance merged those separate steps and prevented the
// automatic checker from ever receiving a before/after pair.
const LINE_GAP = 18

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
  return { x: left, y: top, width: right - left, height: bottom - top }
}

function centerY(bounds: Bounds): number {
  return bounds.y + bounds.height / 2
}

function overlapsLine(line: WorkingLine, stroke: Bounds): boolean {
  const gap = Math.max(LINE_GAP, Math.max(line.height, stroke.height) * 0.9)
  return centerY(stroke) >= line.y - gap && centerY(stroke) <= line.y + line.height + gap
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

/**
 * Groups nearby ink strokes into horizontal handwriting lines. It is
 * deliberately geometry-only: recognition and correctness live elsewhere.
 */
export function segmentInk(strokes: readonly SegmentStroke[]): InkLine[] {
  const measured = strokes
    .map((stroke) => ({ stroke, bounds: boundsOf(stroke.points) }))
    .filter((item): item is { stroke: SegmentStroke; bounds: Bounds } => item.bounds !== undefined)
    .sort((left, right) => centerY(left.bounds) - centerY(right.bounds) || left.bounds.x - right.bounds.x)

  const lines: WorkingLine[] = []
  for (const { stroke, bounds } of measured) {
    const match = lines.find((line) => overlapsLine(line, bounds))
    if (match) {
      merge(match, bounds, stroke.id)
      continue
    }
    lines.push({ ...bounds, strokeIds: [stroke.id] })
  }

  return lines
    .sort((left, right) => left.y - right.y || left.x - right.x)
    .map((line) => ({
      strokeIds: [...line.strokeIds],
      x: line.x,
      y: line.y,
      width: line.width,
      height: line.height,
    }))
}
