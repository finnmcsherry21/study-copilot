import { createAnnotationLayer } from './annotations'
import { checkAlgebraStep, checkUnits } from './checker'
import { defaultSettings } from './settings'
import { createShell, mountNotebookCanvas } from './shell'

const shell = createShell()
const marks = createAnnotationLayer()
const settings = defaultSettings()
const root = document.querySelector('#app')

if (root) {
  const title = document.createElement('h1')
  title.textContent = 'Study Copilot'

  const summary = document.createElement('p')
  summary.textContent =
    'Write directly on the notebook page. Your ink stays on this page while the other Study Copilot features are built around it.'

  const notebook = document.createElement('section')
  notebook.className = 'notebook'
  notebook.setAttribute('aria-label', 'Notebook page')

  const status = document.createElement('p')
  const algebra = settings.checks.algebra ? 'on' : 'off'
  const units = settings.checks.units ? 'on' : 'off'
  const showStatus = () => {
    status.textContent = `Page ${shell.page.id}: ${shell.page.strokes.length} strokes, ${marks.list().length} marks. Algebra check ${algebra}, units check ${units}, feedback ${settings.feedbackMode}.`
  }
  showStatus()
  shell.onStrokeFinished(showStatus)

  const brokenStep = checkAlgebraStep('2x - 6 = 4', '2x = -2')
  const unitsMismatch = checkUnits('10 N + 2 m')
  const samples = document.createElement('p')
  const stepLabel = brokenStep.ok ? 'accepted' : 'flagged'
  const unitsLabel = unitsMismatch.ok ? 'accepted' : 'flagged'
  samples.textContent = `Sample check: 2x - 6 = 4 followed by 2x = -2 is ${stepLabel}. 10 N + 2 m is ${unitsLabel}.`

  root.replaceChildren(title, summary, notebook, status, samples)
  const unmountNotebook = mountNotebookCanvas(notebook, shell)
  window.addEventListener('pagehide', unmountNotebook, { once: true })
}
