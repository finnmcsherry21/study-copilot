/** Use 0.5 when the device reports no pressure. */
export function pressureOf(value: number | undefined): number {
  if (value === undefined || Number.isNaN(value) || value <= 0) return 0.5
  return Math.min(1, value)
}

/**
 * A Pencil or mouse writes. A narrow finger writes only when finger drawing
 * is turned on. A wide touch is a palm and never becomes ink.
 */
export function drawsInk(input: { pointerType: string; fingerDraw: boolean; width: number }): boolean {
  if (input.pointerType === 'pen' || input.pointerType === 'mouse') return true
  if (input.pointerType === 'touch' && input.fingerDraw && input.width <= 80) return true
  return false
}

/** Two-finger tap undoes. Three-finger tap redoes. A drag is a scroll, not a tap. */
export function tapGesture(fingers: number, moved: number, elapsedMs: number): 'undo' | 'redo' | 'none' {
  if (moved > 12 || elapsedMs > 320) return 'none'
  if (fingers === 3) return 'redo'
  if (fingers === 2) return 'undo'
  return 'none'
}
