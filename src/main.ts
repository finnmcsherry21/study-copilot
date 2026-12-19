import { browserStore } from './storage'
import { segmentInk } from './segment'
import {
  createShell,
  createDeferredSaver,
  loadInk,
  mountStudyPage,
  saveInk,
  type AppShell,
  type CanvasFeedbackMark,
  type MathCheckStatus,
  type StudyPage,
  type Stroke,
} from './shell'
import {
  BALANCED_GLYPH_CONFIDENCE,
  BALANCED_GLYPH_MARGIN,
  GLYPH_CONFIDENCE_MARGIN,
  HIGH_GLYPH_CONFIDENCE,
  classifyGlyphGroups,
  neatGlyphInk,
  type GlyphClassifyOptions,
  type GlyphInkStroke,
  type RecognitionEngine,
} from './recognition'

export interface HandwrittenMathResult {
  status: MathCheckStatus
  marks: CanvasFeedbackMark[]
}

/** Quiet period after the Pencil lifts before newly written glyphs are inspected. */
export const AUTO_NEATEN_DELAY_MS = 500

export interface AutoNeatenPage {
  getAutoNeaten(): boolean
  getAutoNeatenDelayMs?: () => number
  getAutoNeatenStrictness?: () => 'conservative' | 'balanced'
}

export function glyphClassifyOptions(
  strictness: 'conservative' | 'balanced' = 'conservative',
): GlyphClassifyOptions {
  if (strictness === 'balanced') {
    return { minConfidence: BALANCED_GLYPH_CONFIDENCE, minMargin: BALANCED_GLYPH_MARGIN }
  }
  return { minConfidence: HIGH_GLYPH_CONFIDENCE, minMargin: GLYPH_CONFIDENCE_MARGIN }
}

export interface NeatenReplacement {
  rawIds: string[]
  neatIds: string[]
}

/**
 * Rewrites high-confidence glyphs in place. Low-confidence ink is left alone.
 * Already-neat glyphs and ids in `skipIds` are not rewritten.
 */
export function neatenPageGlyphs(
  shell: AppShell,
  skipIds: ReadonlySet<string> = new Set(),
  options: GlyphClassifyOptions = {},
): NeatenReplacement[] {
  const pending = shell.page.strokes.filter((stroke) => !skipIds.has(stroke.id))
  const classified = classifyGlyphGroups(pending.map(toGlyphStroke), options)
  const replacements: NeatenReplacement[] = []
  for (const item of classified) {
    if (item.kind !== 'classified' || item.alreadyNeat) continue
    const sources = pending.filter((stroke) => item.strokeIds.includes(stroke.id))
    const sample = sources[0]
    if (!sample) continue
    const neat = neatGlyphInk(item.glyph, item.bounds, { color: sample.color, size: sample.size })
    const added = shell.replaceStrokes(
      item.strokeIds,
      neat.map((stroke) => ({ points: stroke.points, color: stroke.color, size: stroke.size })),
    )
    if (added.length === 0) continue
    replacements.push({ rawIds: item.strokeIds, neatIds: added.map((stroke) => stroke.id) })
  }
  return replacements
}

function toGlyphStroke(stroke: Stroke): GlyphInkStroke {
  return {
    id: stroke.id,
    color: stroke.color,
    size: stroke.size,
    points: stroke.points.map((point) => ({ x: point.x, y: point.y })),
  }
}

/**
 * After writing pauses, inspects new strokes and neatens high-confidence
 * glyphs. The live pointermove path is never involved.
 */
export function installAutoNeaten(
  shell: AppShell,
  page: AutoNeatenPage,
  delayMs = AUTO_NEATEN_DELAY_MS,
): { stop(): void } {
  let timer: ReturnType<typeof setTimeout> | undefined
  let generation = 0
  const skipIds = new Set<string>()
  const replacements: NeatenReplacement[] = []

  const restoreUndoneRawInk = () => {
    const ids = new Set(shell.page.strokes.map((stroke) => stroke.id))
    for (const item of replacements) {
      const rawBack = item.rawIds.every((id) => ids.has(id))
      const neatGone = item.neatIds.every((id) => !ids.has(id))
      if (rawBack && neatGone) {
        for (const id of item.rawIds) skipIds.add(id)
      }
    }
  }

  const run = (requested: number) => {
    if (requested !== generation) return
    if (!page.getAutoNeaten()) return
    const strictness = page.getAutoNeatenStrictness?.() ?? 'conservative'
    replacements.push(...neatenPageGlyphs(shell, skipIds, glyphClassifyOptions(strictness)))
  }

  const schedule = () => {
    restoreUndoneRawInk()
    generation += 1
    const requested = generation
    if (timer !== undefined) clearTimeout(timer)
    const wait = page.getAutoNeatenDelayMs?.() ?? delayMs
    timer = setTimeout(() => {
      run(requested)
    }, wait)
  }

  const stop = shell.onPageChanged(schedule)
  return {
    stop() {
      stop()
      if (timer !== undefined) clearTimeout(timer)
    },
  }
}

/**
 * Checks handwritten math after the writer pauses. A single false arithmetic
 * line such as `2 + 2 = 5` is flagged on its own. Two stacked equations are
 * read as a step. Recognition stays local and never blocks drawing.
 */
export async function checkHandwrittenMath(
  strokes: readonly Stroke[],
  engine: RecognitionEngine,
): Promise<HandwrittenMathResult> {
  const lines = segmentInk(strokes)
  const current = lines.at(-1)
  if (!current) {
    return {
      status: {
        state: 'needs-ink',
        message: 'Write an equation, then pause so it can be checked.',
      },
      marks: [],
    }
  }

  const byId = new Map(strokes.map((stroke) => [stroke.id, stroke]))
  const strokesFor = (ids: readonly string[]) =>
    ids.flatMap((id) => {
      const stroke = byId.get(id)
      return stroke ? [{ points: stroke.points, width: stroke.size }] : []
    })

  const recognition = await import('./recognition')
  const checker = await import('./checker')
  const previous = lines.at(-2)
  const currentRead = await recognition.recognizeMathLine(strokesFor(current.strokeIds), engine)
  if (currentRead.kind !== 'recognized') {
    return {
      status: {
        state: previous ? 'unreadable' : 'needs-ink',
        message: previous
          ? 'I could not read both lines yet. Keep each equation on its own line, then try again.'
          : 'Write an equation, then pause so it can be checked.',
      },
      marks: [],
    }
  }

  const currentText = recognition.latexToCheckerText(currentRead.latex)
  const lone = checker.checkEquation(currentText)
  if (!lone.ok && lone.issues.some((issue) => issue.kind === 'algebra')) {
    return {
      status: {
        state: 'broken',
        message: 'I found a possible algebra mistake in the circled line.',
      },
      marks: [markOf(current)],
    }
  }

  if (!previous) {
    return {
      status: {
        state: 'needs-ink',
        message: 'Write the next equation line, then pause so the step can be checked.',
      },
      marks: [],
    }
  }

  const before = await recognition.recognizeMathLine(strokesFor(previous.strokeIds), engine)
  if (before.kind !== 'recognized') {
    return {
      status: {
        state: 'unreadable',
        message: 'I could not read both lines yet. Keep each equation on its own line, then try again.',
      },
      marks: [],
    }
  }

  const result = checker.checkAlgebraStep(
    recognition.latexToCheckerText(before.latex),
    currentText,
  )
  if (!result.ok && result.issues.some((issue) => issue.kind === 'algebra')) {
    return {
      status: {
        state: 'broken',
        message: 'I found a possible algebra mistake in the lower circled line.',
      },
      marks: [markOf(current)],
    }
  }
  if (!result.ok) {
    return {
      status: {
        state: 'unreadable',
        message: 'I read the ink, but it does not look like two complete algebra equations yet.',
      },
      marks: [],
    }
  }
  return {
    status: { state: 'correct', message: 'These two algebra steps are consistent.' },
    marks: [],
  }
}

function markOf(line: { x: number; y: number; width: number; height: number }): CanvasFeedbackMark {
  return { x: line.x, y: line.y, width: line.width, height: line.height }
}

function installMathFeedback(
  shell: AppShell,
  page: StudyPage,
): { checkNow(): Promise<void>; stop(): void } {
  let timer: number | undefined
  let generation = 0
  let engine: RecognitionEngine | undefined

  const report = (status: MathCheckStatus) => {
    page.setMathStatus(status)
  }

  const schedule = () => {
    generation += 1
    const requested = generation
    page.setFeedback([])
    if (timer !== undefined) window.clearTimeout(timer)
    if (page.getAutoMathCheck?.() === false) {
      page.setMathStatus({
        state: 'ready',
        message: 'Automatic checking is off. Use Check latest math when you want a local result.',
      })
      return
    }
    timer = window.setTimeout(() => {
      void checkNewestLines(requested)
    }, 1_250)
  }

  const ensureEngine = async () => {
    const recognition = await import('./recognition')
    engine ??= recognition.createOnDeviceRecognitionEngine()
    return engine
  }

  const checkNewestLines = async (requested: number) => {
    try {
      report({ state: 'checking', message: 'Reading your latest equation lines locally…' })
      const active = await ensureEngine()
      const result = await checkHandwrittenMath(shell.page.strokes, active)
      if (requested !== generation) return
      page.setFeedback(result.marks)
      report(result.status)
    } catch {
      if (requested !== generation) return
      report({
        state: 'unavailable',
        message: 'Math Check could not start here. Your writing is still saved and usable.',
      })
    }
  }

  const stop = shell.onPageChanged(schedule)
  const warm = () => {
    void ensureEngine()
      .then((active) => active.warm?.())
      .catch(() => undefined)
  }
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(warm)
  else window.setTimeout(warm, 400)

  return {
    async checkNow() {
      generation += 1
      const requested = generation
      if (timer !== undefined) window.clearTimeout(timer)
      page.setFeedback([])
      await checkNewestLines(requested)
    },
    stop() {
      stop()
      if (timer !== undefined) window.clearTimeout(timer)
    },
  }
}

function safeStore(): ReturnType<typeof browserStore> | undefined {
  try {
    return browserStore(localStorage)
  } catch {
    return undefined
  }
}

const root = typeof document === 'undefined' ? null : document.querySelector('#app')

if (root && typeof HTMLElement !== 'undefined' && root instanceof HTMLElement) {
  const shell = createShell()
  let requestMathCheck: () => Promise<void> = async () => {}
  const page = mountStudyPage(root, shell, {
    onMathCheck() {
      void requestMathCheck()
    },
  })

  const store = safeStore()
  let persist = false
  const saver = store
    ? createDeferredSaver<readonly Stroke[]>((strokes) => {
        try {
          saveInk(store, strokes)
        } catch {
          // A full or blocked store should not stop drawing.
        }
      })
    : undefined
  shell.onPageChanged(() => {
    if (persist) saver?.request(shell.page.strokes)
  })
  if (store) {
    for (const stroke of loadInk(store)) {
      shell.addStroke(stroke.points, { color: stroke.color, size: stroke.size }, { history: false })
    }
  }
  persist = true
  const mathFeedback = installMathFeedback(shell, page)
  requestMathCheck = mathFeedback.checkNow
  const autoNeaten = installAutoNeaten(shell, page)
  page.onSettingsChanged(() => {
    if (!page.getAutoMathCheck()) page.setFeedback([])
  })

  window.addEventListener(
    'pagehide',
    () => {
      autoNeaten.stop()
      mathFeedback.stop()
      saver?.flush()
      page.destroy()
    },
    { once: true },
  )
}
