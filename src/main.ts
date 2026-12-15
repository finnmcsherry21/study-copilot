import { browserStore } from './storage'
import { createShell, loadInk, mountStudyPage, saveInk } from './shell'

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

  window.addEventListener(
    'pagehide',
    () => {
      page.destroy()
    },
    { once: true },
  )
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
