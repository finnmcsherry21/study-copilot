/** Supported auto-neaten glyphs: digits, common math letters, and basic operators. */
export const NEATEN_GLYPHS = [
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'x',
  'y',
  'z',
  'a',
  'b',
  'c',
  'n',
  't',
  '+',
  '-',
  '=',
] as const

export type NeatenGlyph = (typeof NEATEN_GLYPHS)[number]

export interface GlyphPoint {
  x: number
  y: number
}

export type GlyphStrokePoints = readonly GlyphPoint[]

type UnitStroke = ReadonlyArray<readonly [number, number]>

const TEMPLATES: Record<NeatenGlyph, readonly UnitStroke[]> = {
  '0': [ellipse(0.5, 0.5, 0.34, 0.46)],
  '1': [
    [
      [0.38, 0.22],
      [0.52, 0.08],
      [0.52, 0.92],
    ],
    [
      [0.32, 0.92],
      [0.72, 0.92],
    ],
  ],
  '2': [
    [
      [0.22, 0.28],
      [0.28, 0.12],
      [0.5, 0.08],
      [0.74, 0.16],
      [0.78, 0.34],
      [0.62, 0.52],
      [0.28, 0.78],
      [0.22, 0.9],
      [0.8, 0.9],
    ],
  ],
  '3': [
    [
      [0.24, 0.18],
      [0.5, 0.08],
      [0.76, 0.2],
      [0.7, 0.4],
      [0.46, 0.48],
      [0.72, 0.58],
      [0.76, 0.8],
      [0.5, 0.92],
      [0.24, 0.82],
    ],
  ],
  '4': [
    [
      [0.62, 0.08],
      [0.22, 0.62],
      [0.8, 0.62],
    ],
    [
      [0.62, 0.08],
      [0.62, 0.92],
    ],
  ],
  '5': [
    [
      [0.74, 0.1],
      [0.28, 0.1],
      [0.26, 0.46],
      [0.5, 0.4],
      [0.74, 0.52],
      [0.72, 0.8],
      [0.48, 0.92],
      [0.24, 0.8],
    ],
  ],
  '6': [
    [
      [0.68, 0.12],
      [0.4, 0.18],
      [0.26, 0.42],
      [0.28, 0.72],
      [0.5, 0.9],
      [0.74, 0.74],
      [0.7, 0.52],
      [0.46, 0.46],
      [0.3, 0.58],
    ],
  ],
  '7': [
    [
      [0.22, 0.12],
      [0.8, 0.12],
      [0.38, 0.92],
    ],
  ],
  '8': [ellipse(0.5, 0.3, 0.28, 0.24), ellipse(0.5, 0.72, 0.32, 0.26)],
  '9': [
    [
      [0.7, 0.42],
      [0.52, 0.12],
      [0.28, 0.28],
      [0.3, 0.5],
      [0.54, 0.56],
      [0.72, 0.4],
      [0.68, 0.78],
      [0.42, 0.92],
    ],
  ],
  x: [
    [
      [0.18, 0.12],
      [0.82, 0.88],
    ],
    [
      [0.82, 0.12],
      [0.18, 0.88],
    ],
  ],
  y: [
    [
      [0.18, 0.1],
      [0.5, 0.52],
    ],
    [
      [0.82, 0.1],
      [0.5, 0.52],
      [0.38, 0.92],
    ],
  ],
  z: [
    [
      [0.2, 0.14],
      [0.8, 0.14],
      [0.2, 0.86],
      [0.8, 0.86],
    ],
  ],
  a: [
    ellipse(0.46, 0.58, 0.28, 0.3),
    [
      [0.74, 0.3],
      [0.74, 0.88],
    ],
  ],
  b: [
    [
      [0.28, 0.08],
      [0.28, 0.92],
    ],
    [
      [0.28, 0.5],
      [0.5, 0.42],
      [0.74, 0.56],
      [0.7, 0.82],
      [0.46, 0.92],
      [0.28, 0.82],
    ],
  ],
  c: [
    [
      [0.74, 0.28],
      [0.58, 0.12],
      [0.32, 0.18],
      [0.2, 0.5],
      [0.32, 0.82],
      [0.58, 0.88],
      [0.74, 0.72],
    ],
  ],
  n: [
    [
      [0.22, 0.88],
      [0.22, 0.28],
      [0.22, 0.18],
      [0.5, 0.12],
      [0.76, 0.28],
      [0.76, 0.88],
    ],
  ],
  t: [
    [
      [0.5, 0.08],
      [0.5, 0.92],
    ],
    [
      [0.22, 0.34],
      [0.78, 0.34],
    ],
  ],
  '+': [
    [
      [0.5, 0.12],
      [0.5, 0.88],
    ],
    [
      [0.12, 0.5],
      [0.88, 0.5],
    ],
  ],
  '-': [
    [
      [0.12, 0.5],
      [0.88, 0.5],
    ],
  ],
  '=': [
    [
      [0.12, 0.36],
      [0.88, 0.36],
    ],
    [
      [0.12, 0.64],
      [0.88, 0.64],
    ],
  ],
}

function ellipse(cx: number, cy: number, rx: number, ry: number): UnitStroke {
  const points: Array<readonly [number, number]> = []
  const steps = 20
  for (let index = 0; index <= steps; index += 1) {
    const angle = (Math.PI * 2 * index) / steps - Math.PI / 2
    points.push([cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry])
  }
  return points
}

export function isNeatenGlyph(value: string): value is NeatenGlyph {
  return (NEATEN_GLYPHS as readonly string[]).includes(value)
}

/** Unit-square strokes for a glyph, y grows downward like the canvas. */
export function templateStrokes(glyph: NeatenGlyph): GlyphStrokePoints[] {
  return TEMPLATES[glyph].map((stroke) => stroke.map(([x, y]) => ({ x, y })))
}

export function densifyStroke(points: GlyphStrokePoints, spacing = 0.04): GlyphPoint[] {
  if (points.length === 0) return []
  const first = points[0]
  if (!first) return []
  if (points.length === 1) return [{ x: first.x, y: first.y }]
  const dense: GlyphPoint[] = [{ x: first.x, y: first.y }]
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1]
    const end = points[index]
    if (!start || !end) continue
    const length = Math.hypot(end.x - start.x, end.y - start.y)
    const steps = Math.max(1, Math.ceil(length / spacing))
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps
      dense.push({
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t,
      })
    }
  }
  return dense
}
