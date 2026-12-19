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
import type { RecognitionEngine } from './recognition'

export interface HandwrittenMathResult {
  status: MathCheckStatus
  marks: CanvasFeedbackMark[]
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

  window.addEventListener(
    'pagehide',
    () => {
      mathFeedback.stop()
      saver?.flush()
      page.destroy()
    },
    { once: true },
  )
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
