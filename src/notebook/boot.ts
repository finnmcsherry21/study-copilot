import '../theme/safari.css'
import { demoProblems, type DemoProblem } from '../demo'
import { listHistory } from '../history'
import { browserStore, loadProblems, saveProblems, type SavedProblem } from '../storage'
import { createStepPanel, type StepVerdict } from '../steps'
import { lineChecker, verdictFor } from './verdicts'

function linesFrom(panel: HTMLElement): { previous: string; next: string } {
  const areas = Array.from(panel.querySelectorAll('textarea'))
  return {
    previous: areas[0]?.value ?? '',
    next: areas[1]?.value ?? '',
  }
}

export function mountNotebook(parent: ParentNode): void {
  const root = document.createElement('section')
  root.className = 'notebook'
  parent.prepend(root)

  const title = document.createElement('h1')
  title.className = 'notebook-title'
  title.textContent = 'Study Copilot'

  const note = document.createElement('p')
  note.className = 'notebook-note'
  note.textContent =
    'Type the line you had and the new line, then check it. Or open a sample. The algebra sample ends on 2x = -2, which is wrong.'

  const demos = document.createElement('div')
  const chain = document.createElement('div')
  chain.className = 'notebook-chain'
  const panel = createStepPanel(lineChecker)
  const historyHeading = document.createElement('h2')
  historyHeading.className = 'step-heading'
  historyHeading.textContent = 'Past problems'
  const history = document.createElement('ul')
  history.className = 'history-list'

  const store = browserStore(localStorage)
  let problems = loadProblems(store)

  function renderHistory(): void {
    history.replaceChildren()
    const items = listHistory(problems)
    if (items.length === 0) {
      const empty = document.createElement('li')
      empty.textContent = 'Nothing saved yet.'
      history.append(empty)
      return
    }
    for (const item of items) {
      const row = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'history-button'
      button.textContent = item.title
      button.addEventListener('click', () => {
        const found = problems.find((problem) => problem.id === item.id)
        const last = found?.steps.at(-1)
        if (!last) return
        panel.setLines(last.previous, last.next)
        panel.check()
      })
      row.append(button)
      history.append(row)
    }
  }

  function remember(titleText: string, previous: string, next: string, verdict: StepVerdict): void {
    if (previous.trim().length === 0 || next.trim().length === 0) return
    const id =
      titleText
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'problem'
    const step = { previous, next, ok: verdict.ok, detail: verdict.detail }
    const now = new Date().toISOString()
    const existing = problems.find((problem) => problem.id === id)
    if (existing) {
      existing.title = titleText
      existing.updatedAt = now
      existing.steps = [...existing.steps, step]
    } else {
      const created: SavedProblem = { id, title: titleText, updatedAt: now, steps: [step] }
      problems = [created, ...problems]
    }
    saveProblems(store, problems)
    renderHistory()
  }

  function showProblem(problem: DemoProblem): void {
    const list = document.createElement('ol')
    for (const step of problem.steps) {
      const verdict = verdictFor(step.previous, step.next)
      const item = document.createElement('li')
      item.textContent = `${step.previous} → ${step.next}: ${verdict.headline}. ${verdict.detail}`
      list.append(item)
    }
    chain.replaceChildren(list)
    const flagged =
      [...problem.steps].reverse().find((step) => step.expected === 'broken') ?? problem.steps.at(-1)
    if (!flagged) return
    panel.setLines(flagged.previous, flagged.next)
    const verdict = panel.check()
    remember(problem.title, flagged.previous, flagged.next, verdict)
  }

  for (const problem of demoProblems()) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'demo-button'
    button.textContent = problem.title
    button.addEventListener('click', () => {
      showProblem(problem)
    })
    demos.append(button)
  }

  panel.element.querySelector('.step-check')?.addEventListener('click', () => {
    const { previous, next } = linesFrom(panel.element)
    remember('My step', previous, next, verdictFor(previous, next))
  })

  root.append(title, note, demos, chain, panel.element, historyHeading, history)
  renderHistory()
  const algebra = demoProblems().find((problem) => problem.id === 'algebra')
  if (algebra) showProblem(algebra)
}

if (typeof document !== 'undefined') {
  mountNotebook(document.body)
}
