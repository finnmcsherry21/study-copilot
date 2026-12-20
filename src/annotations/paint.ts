import type { CircleMark, Mark, OverlayContext, OverlaySize, TextMark } from './types'

/** Same red as the notebook pen swatch in UI_SPEC. */
export const CIRCLE_COLOR = '#d23b3b'
/** Same dark ink as the notebook pen swatch in UI_SPEC. */
export const TEXT_COLOR = '#1c1915'

const CIRCLE_LINE_WIDTH = 2
const CIRCLE_FONT = '16px sans-serif'
const TEXT_FONT = '18px sans-serif'
const LABEL_GAP = 4
const FULL_TURN = Math.PI * 2

function finite(value: number): boolean {
  return Number.isFinite(value)
}

function overlaySize(context: OverlayContext, size?: OverlaySize): OverlaySize {
  if (size && finite(size.width) && finite(size.height)) {
    return { width: Math.max(0, size.width), height: Math.max(0, size.height) }
  }
  const canvas = context.canvas
  if (canvas && finite(canvas.width) && finite(canvas.height)) {
    return { width: Math.max(0, canvas.width), height: Math.max(0, canvas.height) }
  }
  return { width: 0, height: 0 }
}

function paintCircle(context: OverlayContext, mark: CircleMark): boolean {
  if (!finite(mark.x) || !finite(mark.y) || !finite(mark.radius) || mark.radius <= 0) {
    return false
  }
  context.save()
  context.beginPath()
  context.arc(mark.x, mark.y, mark.radius, 0, FULL_TURN)
  context.strokeStyle = CIRCLE_COLOR
  context.lineWidth = CIRCLE_LINE_WIDTH
  context.stroke()
  if (mark.label) {
    context.fillStyle = CIRCLE_COLOR
    context.font = CIRCLE_FONT
    context.fillText(mark.label, mark.x + mark.radius + LABEL_GAP, mark.y)
  }
  context.restore()
  return true
}

function paintText(context: OverlayContext, mark: TextMark): boolean {
  if (!finite(mark.x) || !finite(mark.y) || mark.text.length === 0) {
    return false
  }
  context.save()
  context.fillStyle = TEXT_COLOR
  context.font = TEXT_FONT
  context.fillText(mark.text, mark.x, mark.y)
  context.restore()
  return true
}

/**
 * Draw the given marks onto an overlay context, in list order.
 * Circle marks become stroked circles. Text marks become fillText calls.
 * Marks that cannot be drawn are skipped. Returns the ids that were painted.
 */
export function paintMarks(context: OverlayContext, marks: readonly Mark[]): string[] {
  const painted: string[] = []
  for (const mark of marks) {
    const drawn = mark.kind === 'circle' ? paintCircle(context, mark) : paintText(context, mark)
    if (drawn) painted.push(mark.id)
  }
  return painted
}

/** Clear the overlay canvas. Uses the given size, or the context canvas size. */
export function clearOverlay(context: OverlayContext, size?: OverlaySize): void {
  const box = overlaySize(context, size)
  context.clearRect(0, 0, box.width, box.height)
}

/**
 * Clear the overlay, then paint the current marks.
 * This is the redraw path after add or clear.
 */
export function redrawOverlay(
  context: OverlayContext,
  marks: readonly Mark[],
  size?: OverlaySize,
): string[] {
  clearOverlay(context, size)
  return paintMarks(context, marks)
}
