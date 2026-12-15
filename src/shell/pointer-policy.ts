/** Use 0.5 when the device reports no pressure. */
export function pressureOf(value: number | undefined): number {
  if (value === undefined || Number.isNaN(value) || value <= 0) return 0.5
  return Math.min(1, value)
}

/**
 * This notebook is deliberately Pencil-only.  Touch contacts (including a
 * resting palm) and mouse input must never become ink or interfere with an
 * active Pencil stroke.
 *
 * `fingerDraw` and `width` remain in the input shape for callers compiled
 * against the original prototype API, but are intentionally ignored.
 */
export function drawsInk(input: { pointerType: string; fingerDraw: boolean; width: number }): boolean {
  return input.pointerType === 'pen'
}

/** Two-finger tap undoes. Three-finger tap redoes. A drag is a scroll, not a tap. */
export function tapGesture(fingers: number, moved: number, elapsedMs: number): 'undo' | 'redo' | 'none' {
  if (moved > 12 || elapsedMs > 320) return 'none'
  if (fingers === 3) return 'redo'
  if (fingers === 2) return 'undo'
  return 'none'
}
