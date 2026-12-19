/** Axis-aligned bounds of one handwritten line, matching `InkLine` from segmentation. */
export interface LineBounds {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Checker outcome for one line. `ok` and `issues` match `CheckResult`.
 * A syntax-only failure is unreadable, not a broken step.
 */
export interface LineCheck {
  ok: boolean
  issues?: readonly { kind: string }[]
}

export type LineVerdict = 'broken' | 'accepted' | 'unreadable' | 'unmarked'

export type FlagStyle = 'underline' | 'margin'

/** Subtle red mark the caller paints. Geometry only; this module does not draw. */
export interface FlagMark {
  kind: FlagStyle
  x: number
  y: number
  width: number
  height: number
  color: string
}

export interface CheckedLine extends LineBounds {
  /** Missing or omitted check means the line was never marked. */
  check?: LineCheck | LineVerdict | null
}

export interface FlagOptions {
  style?: FlagStyle
}
