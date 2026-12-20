import type {
  CheckedLine,
  FlagMark,
  FlagOptions,
  FlagStyle,
  LineBounds,
  LineCheck,
  LineVerdict,
} from './types'

/** Same red as the notebook pen swatch in UI_SPEC. */
export const FLAG_COLOR = '#d23b3b'

const UNDERLINE_GAP = 3
const UNDERLINE_THICKNESS = 2
const MARGIN_GAP = 8
const MARGIN_THICKNESS = 3
const MIN_SPAN = 12

function finite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback
}

function span(value: number): number {
  return Math.max(finite(value, 0), MIN_SPAN)
}

/**
 * Map a checker result onto a flag verdict. Algebra and units failures are
 * broken. A syntax failure is unreadable. A missing result stays unmarked so
 * the page does not guess.
 */
export function verdictFromCheck(check: LineCheck | LineVerdict | null | undefined): LineVerdict {
  if (check === undefined || check === null) return 'unmarked'
  if (check === 'broken' || check === 'accepted' || check === 'unreadable' || check === 'unmarked') {
    return check
  }
  if (check.ok) return 'accepted'
  const issues = check.issues ?? []
  if (issues.some((issue) => issue.kind === 'algebra' || issue.kind === 'units')) return 'broken'
  return 'unreadable'
}

function underlineOf(line: LineBounds): FlagMark {
  return {
    kind: 'underline',
    x: finite(line.x, 0),
    y: finite(line.y, 0) + Math.max(finite(line.height, 0), 0) + UNDERLINE_GAP,
    width: span(line.width),
    height: UNDERLINE_THICKNESS,
    color: FLAG_COLOR,
  }
}

function marginOf(line: LineBounds): FlagMark {
  const left = finite(line.x, 0)
  return {
    kind: 'margin',
    x: Math.max(0, left - MARGIN_GAP - MARGIN_THICKNESS),
    y: finite(line.y, 0),
    width: MARGIN_THICKNESS,
    height: span(line.height),
    color: FLAG_COLOR,
  }
}

function markOf(line: LineBounds, style: FlagStyle): FlagMark {
  return style === 'margin' ? marginOf(line) : underlineOf(line)
}

/**
 * Geometry for one handwritten line. A broken line gets one underline or
 * margin mark placed from its bounds. Accepted, unreadable, and unmarked
 * lines return nothing.
 */
export function flagBadLine(line: CheckedLine, options?: FlagOptions): FlagMark | undefined {
  if (verdictFromCheck(line.check) !== 'broken') return undefined
  return markOf(line, options?.style ?? 'underline')
}

/**
 * Marks for a stack of lines, in the same order as the input. Each broken
 * line contributes one mark; every other line contributes none.
 */
export function flagBadLines(lines: readonly CheckedLine[], options?: FlagOptions): FlagMark[] {
  const marks: FlagMark[] = []
  for (const line of lines) {
    const mark = flagBadLine(line, options)
    if (mark) marks.push(mark)
  }
  return marks
}
