export interface CircleMark {
  id: string
  kind: 'circle'
  x: number
  y: number
  radius: number
  label?: string
}

export interface TextMark {
  id: string
  kind: 'text'
  x: number
  y: number
  text: string
}

export type Mark = CircleMark | TextMark

export type NewCircleMark = Omit<CircleMark, 'id'>
export type NewTextMark = Omit<TextMark, 'id'>
export type NewMark = NewCircleMark | NewTextMark

/** Size used when the overlay is cleared before a redraw. */
export interface OverlaySize {
  width: number
  height: number
}

/**
 * The canvas methods this folder uses. A real `CanvasRenderingContext2D`
 * matches this shape. Tests pass a recorder with the same calls.
 */
export interface OverlayContext {
  canvas?: OverlaySize
  save(): void
  restore(): void
  clearRect(x: number, y: number, width: number, height: number): void
  beginPath(): void
  arc(
    x: number,
    y: number,
    radius: number,
    startAngle: number,
    endAngle: number,
  ): void
  stroke(): void
  fillText(text: string, x: number, y: number): void
  strokeStyle: string
  fillStyle: string
  lineWidth: number
  font: string
}

export interface AnnotationLayer {
  add(mark: NewMark): Mark
  list(): readonly Mark[]
  clear(): void
  /** Draw the current marks onto the overlay. Does not clear first. */
  paint(context: OverlayContext): void
  /** Clear the overlay, then draw the current marks. */
  redraw(context: OverlayContext, size?: OverlaySize): void
  /** Ids painted on the last paint or redraw, in draw order. */
  painted(): readonly string[]
  /** True when marks changed after the last paint or redraw. */
  needsRedraw(): boolean
}
