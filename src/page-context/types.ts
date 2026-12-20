/** One text mark already read off the page. A bare string is also accepted. */
export interface PageTextMark {
  text?: string
  /** Circle marks may carry a short label instead of `text`. */
  label?: string
}

export type PageMarkInput = string | PageTextMark

/** Plain text the caller already read from the notebook page. */
export interface PageSnapshot {
  /** Lines in reading order, top to bottom. */
  lines?: readonly string[]
  /** Optional units reminder, such as SI units. */
  unitsNote?: string | null
  /** Text marks already on the page. */
  marks?: readonly PageMarkInput[]
}
