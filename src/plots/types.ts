export interface PlotSize {
  width: number
  height: number
}

export interface LinePoint {
  x: number
  y: number
}

export interface Bar {
  index: number
  value: number
  x: number
  y: number
  width: number
  height: number
}

export interface PlotBox extends PlotSize {
  left: number
  right: number
  top: number
  bottom: number
}

/** Caller-owned host. A div, SVG node, or canvas all work. */
export interface PlotContainer {
  innerHTML?: string
  clientWidth?: number
  clientHeight?: number
  width?: number
  height?: number
  querySelector?: (selector: string) => unknown
  getContext?: (kind: '2d') => CanvasPlotContext | null
}

export interface CanvasPlotContext {
  fillStyle: string
  strokeStyle: string
  lineWidth: number
  clearRect(x: number, y: number, width: number, height: number): void
  fillRect(x: number, y: number, width: number, height: number): void
  beginPath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  stroke(): void
  arc?(x: number, y: number, radius: number, start: number, end: number): void
  fill?(): void
}
