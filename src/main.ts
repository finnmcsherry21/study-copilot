import { browserStore } from './storage'
import { segmentInk } from './segment'
import {
  createShell,
  loadInk,
  mountStudyPage,
  saveInk,
  type AppShell,
  type StudyPage,
  type Stroke,
} from './shell'

const root = document.querySelector('#app')

if (root instanceof HTMLElement) {
  const shell = createShell()
  const page = mountStudyPage(root, shell, {
    onTutorOpen(panel) {
      window.requestAnimationFrame(() => {
        void decorateTutor(panel)
      })
    },
  })

  const store = safeStore()
  let persist = false
  shell.onPageChanged(() => {
    if (!persist || !store) return
    try {
      saveInk(store, shell.page.strokes)
    } catch {
      // A full or blocked store should not stop drawing.
    }
  })
  if (store) {
    for (const stroke of loadInk(store)) {
      shell.addStroke(stroke.points, { color: stroke.color, size: stroke.size }, { history: false })
    }
  }
  persist = true
  const stopMathFeedback = installMathFeedback(shell, page)

  window.addEventListener(
    'pagehide',
    () => {
      stopMathFeedback()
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
function installMathFeedback(shell: AppShell, page: StudyPage): () => void {
  let timer: number | undefined
  let generation = 0
  let engine: import('./recognition').RecognitionEngine | undefined
  const warmTimer = window.setTimeout(() => {
    void import('./recognition')
      .then((recognition) => {
        engine ??= recognition.createOnDeviceRecognitionEngine()
        return engine.warm?.()
      })
      .catch(() => {
        // Recognition remains optional; handwriting must always work.
      })
  }, 900)

  const schedule = () => {
    generation += 1
    const requested = generation
    page.setFeedback([])
    if (timer !== undefined) window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      void checkNewestLines(requested)
    }, 850)
  }

  const checkNewestLines = async (requested: number) => {
    const strokes = shell.page.strokes
    const lines = segmentInk(strokes)
    const previous = lines.at(-2)
    const current = lines.at(-1)
    if (!previous || !current) return

    const byId = new Map(strokes.map((stroke) => [stroke.id, stroke]))
    const strokesFor = (ids: readonly string[]): Stroke[] =>
      ids.flatMap((id) => {
        const stroke = byId.get(id)
        return stroke ? [stroke] : []
      })

    try {
      const recognition = await import('./recognition')
      const checker = await import('./checker')
      engine ??= recognition.createOnDeviceRecognitionEngine()
      // The small on-device inference engine is shared and may use one Web
      // Assembly session, so recognize lines in order rather than racing two
      // calls against the same model instance.
      const before = await recognition.recognizeMathLine(strokesFor(previous.strokeIds), engine)
      const after = await recognition.recognizeMathLine(strokesFor(current.strokeIds), engine)
      if (requested !== generation || before.kind !== 'recognized' || after.kind !== 'recognized') return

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
      }
    } catch {
      // An unsupported model/browser should leave the notebook usable. No
      // network fallback or guessed error mark is allowed here.
    }
  }

  const stop = shell.onPageChanged(schedule)
  return () => {
    stop()
    if (timer !== undefined) window.clearTimeout(timer)
    if (warmTimer !== undefined) window.clearTimeout(warmTimer)
  }
}

function safeStore(): ReturnType<typeof browserStore> | undefined {
  try {
    return browserStore(localStorage)
  } catch {
    return undefined
  }
}

async function decorateTutor(panel: HTMLElement): Promise<void> {
  const mathHost = panel.querySelector('.tutor-math')
  if (mathHost && mathHost.childElementCount === 0) {
    const { renderMathHtml } = await import('./render')
    mathHost.innerHTML = renderMathHtml(String.raw`\int_0^1 x^{2}\,dx`)
  }
  const plotHost = panel.querySelector('.tutor-plot')
  if (plotHost instanceof HTMLElement && plotHost.childElementCount === 0) {
    try {
      const { mountPlot, samplePlot } = await import('./plot')
      await mountPlot(plotHost, samplePlot('x^2'))
    } catch {
      // The sample plot is optional. The blank page still works without it.
    }
  }
}
