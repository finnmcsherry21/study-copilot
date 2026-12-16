import { browserStore } from './storage'
import { segmentInk } from './segment'
import {
  createShell,
  createDeferredSaver,
  loadInk,
  mountStudyPage,
  saveInk,
  type AppShell,
  type MathCheckStatus,
  type StudyPage,
  type Stroke,
} from './shell'

const root = document.querySelector('#app')

if (root instanceof HTMLElement) {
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
 * Checks the newest two recognized handwriting lines after the writer pauses.
 * The recognizer, parser, and checker all run in the browser; a recognition
 * failure never blocks drawing or creates a false red mark.
 */
function installMathFeedback(
  shell: AppShell,
  page: StudyPage,
): { checkNow(): Promise<void>; stop(): void } {
  let timer: number | undefined
  let generation = 0
  let engine: import('./recognition').RecognitionEngine | undefined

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

  const checkNewestLines = async (requested: number) => {
    const strokes = shell.page.strokes
    const lines = segmentInk(strokes)
    const previous = lines.at(-2)
    const current = lines.at(-1)
    if (!previous || !current) {
      report({
        state: 'needs-ink',
        message: 'Write two separate equation lines, then check again.',
      })
      return
    }

    const byId = new Map(strokes.map((stroke) => [stroke.id, stroke]))
    const strokesFor = (ids: readonly string[]): Stroke[] =>
      ids.flatMap((id) => {
        const stroke = byId.get(id)
        return stroke ? [stroke] : []
      })

    try {
      report({ state: 'checking', message: 'Reading your latest two equation lines locally…' })
      const recognition = await import('./recognition')
      const checker = await import('./checker')
      engine ??= recognition.createOnDeviceRecognitionEngine()
      // The small on-device inference engine is shared and may use one Web
      // Assembly session, so recognize lines in order rather than racing two
      // calls against the same model instance.
      const before = await recognition.recognizeMathLine(strokesFor(previous.strokeIds), engine)
      const after = await recognition.recognizeMathLine(strokesFor(current.strokeIds), engine)
      if (requested !== generation) return
      if (before.kind !== 'recognized' || after.kind !== 'recognized') {
        report({
          state: 'unreadable',
          message: 'I could not read both lines yet. Keep each equation on its own line, then try again.',
        })
        return
      }

      const result = checker.checkAlgebraStep(
        recognition.latexToCheckerText(before.latex),
        recognition.latexToCheckerText(after.latex),
      )
      if (!result.ok && result.issues.some((issue) => issue.kind === 'algebra')) {
        page.setFeedback([
          {
            x: current.x,
            y: current.y,
            width: current.width,
            height: current.height,
          },
        ])
        report({
          state: 'broken',
          message: 'I found a possible algebra mistake in the lower circled line.',
        })
        return
      }
      if (!result.ok) {
        report({
          state: 'unreadable',
          message: 'I read the ink, but it does not look like two complete algebra equations yet.',
        })
        return
      }
      report({ state: 'correct', message: 'These two algebra steps are consistent.' })
    } catch {
      if (requested !== generation) return
      // An unsupported model/browser must leave the notebook usable. Be
      // explicit about the limitation rather than implying a check happened.
      report({
        state: 'unavailable',
        message: 'Math Check could not start here. Your writing is still saved and usable.',
      })
    }
  }

  const stop = shell.onPageChanged(schedule)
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
