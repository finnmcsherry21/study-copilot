export interface SegmentPoint {
  x: number
  y: number
}

export interface SegmentStroke {
  id: string
  points: readonly SegmentPoint[]
}

export interface InkLine {
  strokeIds: readonly string[]
  x: number
  y: number
  width: number
  height: number
}
