import {
  mountNotebookCanvas,
  type CanvasControls,
  type CanvasFeedbackMark,
} from './mount-notebook-canvas'
import type { AppShell } from './types'

export interface StudyPage {
  destroy(): void
  setFeedback(marks: readonly CanvasFeedbackMark[]): void
  setMathStatus(status: MathCheckStatus): void
  getAutoNeaten(): boolean
}

export interface StudyPageOptions {
  onMathCheck?: () => void
}

/** The visible state of the local checker. It never contains an AI guess. */
export interface MathCheckStatus {
  state: 'ready' | 'checking' | 'needs-ink' | 'unreadable' | 'correct' | 'broken' | 'unavailable'
  message: string
}

const COLORS = [
  { label: 'Black', value: '#1c1915' },
  { label: 'Blue', value: '#2457d6' },
  { label: 'Red', value: '#d23b3b' },
  { label: 'Green', value: '#1f7a4d' },
] as const

const SUBJECTS = ['Math', 'Writing', 'Plotting', 'Coding'] as const

function icon(path: string): string {
  return `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
}

const ICONS = {
  pen: icon('<path d="M4 20l4.2-1.1L19 8.1 15.9 5 5.1 15.8 4 20z"/><path d="M13.8 7.1l3.1 3.1"/>'),
  eraser: icon('<path d="M4 15.5l7.2-7.2a2 2 0 0 1 2.8 0l2.7 2.7a2 2 0 0 1 0 2.8L10.5 20H6.2L4 15.5z"/><path d="M8 20h12"/>'),
  color: icon('<circle cx="12" cy="12" r="6" fill="currentColor" stroke="none"/>'),
  thickness: icon('<path d="M5 7h14"/><path d="M5 12h14" stroke-width="2.6"/><path d="M5 17.5h14" stroke-width="3.4"/>'),
  undo: icon('<path d="M9 7 4 12l5 5"/><path d="M5 12h7a5 5 0 1 1-4.3 7.5"/>'),
  tutor: icon('<path d="M6 16.5V8.8A6 6 0 0 1 18 8.8v7.7"/><path d="M6 16.5h12"/><path d="M9 16.5V19h6v-2.5"/>'),
  more: icon('<circle cx="6" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1" fill="currentColor" stroke="none"/>'),
}

function toolButton(label: string, svg: string): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'tool-button'
  button.setAttribute('aria-label', label)
  button.innerHTML = svg
  return button
}

function hide(element: HTMLElement): void {
  element.setAttribute('hidden', '')
}

function show(element: HTMLElement): void {
  element.removeAttribute('hidden')
}

function isHidden(element: HTMLElement): boolean {
  return element.hasAttribute('hidden')
}

/**
 * Blank handwriting page. The only chrome is the top bar: pen, eraser, color,
 * thickness, undo, co-pilot, and one More menu for everything else.
 */
export function mountStudyPage(root: HTMLElement, shell: AppShell, options: StudyPageOptions = {}): StudyPage {
  const page = document.createElement('div')
  page.className = 'study-page'

  const bar = document.createElement('header')
  bar.className = 'top-bar'
  bar.setAttribute('role', 'toolbar')
  bar.setAttribute('aria-label', 'Tools')

  const pen = toolButton('Pen', ICONS.pen)
  const eraser = toolButton('Eraser', ICONS.eraser)
  const colorButton = toolButton('Color', ICONS.color)
  const thickness = toolButton('Thickness', ICONS.thickness)
  const undo = toolButton('Undo', ICONS.undo)
  undo.title = 'Undo last stroke'
  undo.className = 'tool-button tool-spacer'
  const copilot = toolButton('Co-pilot', ICONS.tutor)
  copilot.setAttribute('aria-pressed', 'false')
  const moreButton = toolButton('More', ICONS.more)
  bar.append(pen, eraser, colorButton, thickness, undo, copilot, moreButton)

  const scroller = document.createElement('div')
  scroller.className = 'page-scroll'
  const canvas: CanvasControls = mountNotebookCanvas(scroller, shell)

  const popover = document.createElement('div')
  popover.className = 'tool-popover'
  popover.setAttribute('role', 'dialog')
  popover.setAttribute('aria-label', 'Pen options')
  hide(popover)

  const colorRow = document.createElement('div')
  colorRow.className = 'swatches'
  for (const swatch of COLORS) {
    const button = toolButton(swatch.label, '')
    button.className = 'swatch'
    button.style.background = swatch.value
    button.addEventListener('click', () => {
      canvas.setInk({ color: swatch.value })
      colorButton.style.color = swatch.value
      hide(popover)
    })
    colorRow.append(button)
  }

  const sizeRow = document.createElement('label')
  sizeRow.className = 'size-slider'
  sizeRow.textContent = 'Thickness'
  const sizeInput = document.createElement('input')
  sizeInput.type = 'range'
  sizeInput.min = '2'
  sizeInput.max = '30'
  sizeInput.step = '1'
  sizeInput.value = String(canvas.getInk().size)
  sizeInput.setAttribute('aria-label', 'Pen thickness')
  sizeInput.addEventListener('input', () => {
    canvas.setInk({ size: Number(sizeInput.value) })
  })
  sizeRow.append(sizeInput)
  popover.append(colorRow, sizeRow)

  const more = document.createElement('div')
  more.className = 'more-menu'
  more.setAttribute('role', 'menu')
  more.setAttribute('aria-label', 'More')
  hide(more)

  const finger = toolButton('Draw with finger', 'Draw with finger')
  finger.className = 'menu-item'
  finger.setAttribute('aria-pressed', 'false')
  finger.addEventListener('click', () => {
    const next = !canvas.getFingerDraw()
    canvas.setFingerDraw(next)
    finger.setAttribute('aria-pressed', next ? 'true' : 'false')
    finger.textContent = next ? 'Draw with finger: On' : 'Draw with finger'
  })
  let autoNeaten = true
  const autoNeatenButton = toolButton('Auto-neaten', 'Auto-neaten: On')
  autoNeatenButton.className = 'menu-item'
  autoNeatenButton.textContent = 'Auto-neaten: On'
  autoNeatenButton.setAttribute('aria-pressed', 'true')
  autoNeatenButton.addEventListener('click', () => {
    autoNeaten = !autoNeaten
    autoNeatenButton.setAttribute('aria-pressed', autoNeaten ? 'true' : 'false')
    autoNeatenButton.textContent = autoNeaten ? 'Auto-neaten: On' : 'Auto-neaten: Off'
  })
  const redo = toolButton('Redo', 'Redo')
  redo.className = 'menu-item'
  redo.addEventListener('click', () => {
    shell.redo()
    hide(more)
  })
  const clear = toolButton('Clear page', 'Clear page')
  clear.className = 'menu-item'
  clear.addEventListener('click', () => {
    shell.clear()
    hide(more)
  })
  more.append(finger, autoNeatenButton, redo, clear)

  const panel = document.createElement('aside')
  panel.className = 'tutor-panel'
  panel.setAttribute('aria-label', 'Co-pilot')
  hide(panel)

  const heading = document.createElement('p')
  heading.className = 'tutor-title'
  heading.textContent = 'Math Check'
  const detail = document.createElement('p')
  detail.className = 'tutor-copy'
  detail.textContent =
    'Write two algebra lines, then check them locally. Your handwriting stays on this device.'
  const checkMath = document.createElement('button')
  checkMath.type = 'button'
  checkMath.className = 'math-check-button'
  checkMath.textContent = 'Check latest math'
  checkMath.setAttribute('aria-label', 'Check latest math')
  const mathStatus = document.createElement('p')
  mathStatus.className = 'math-check-status'
  mathStatus.dataset.state = 'ready'
  mathStatus.textContent = 'Ready when you have written two equation lines.'
  const math = document.createElement('div')
  math.className = 'tutor-math'
  const subjectLabel = document.createElement('p')
  subjectLabel.className = 'tutor-copy'
  subjectLabel.textContent = 'Subject'
  const subjects = document.createElement('div')
  subjects.className = 'subject-modes'
  for (const name of SUBJECTS) {
    const button = toolButton(name, name)
    button.className = 'subject-mode'
    button.setAttribute('aria-pressed', name === 'Math' ? 'true' : 'false')
    button.addEventListener('click', () => {
      panel.dataset.subject = name.toLowerCase()
      for (const item of Array.from(subjects.querySelectorAll('button'))) {
        item.setAttribute('aria-pressed', item === button ? 'true' : 'false')
      }
    })
    subjects.append(button)
  }
  panel.dataset.subject = 'math'
  const stretch = document.createElement('p')
  stretch.className = 'tutor-copy'
  stretch.textContent =
    'Stretch goals: engineering free-body diagrams, circuits, code review, block diagrams, and floor plans.'
  panel.append(heading, detail, checkMath, mathStatus, math, subjectLabel, subjects, stretch)

  page.append(bar, scroller, popover, more, panel)
  root.replaceChildren(page)

  const closeMenus = () => {
    hide(popover)
    hide(more)
  }

  const reflectTool = (next: 'pen' | 'eraser') => {
    pen.setAttribute('aria-pressed', next === 'pen' ? 'true' : 'false')
    eraser.setAttribute('aria-pressed', next === 'eraser' ? 'true' : 'false')
  }
  const stopToolSync = canvas.onToolChanged(reflectTool)
  const selectTool = (next: 'pen' | 'eraser') => {
    canvas.setTool(next)
    reflectTool(next)
  }
  reflectTool(canvas.getTool())
  colorButton.style.color = canvas.getInk().color

  pen.addEventListener('click', () => {
    if (canvas.getTool() === 'pen') {
      if (isHidden(popover)) show(popover)
      else hide(popover)
      hide(more)
      return
    }
    selectTool('pen')
    hide(popover)
  })

  eraser.addEventListener('click', () => {
    selectTool('eraser')
    closeMenus()
  })

  const openPopover = () => {
    show(popover)
    hide(more)
  }
  colorButton.addEventListener('click', openPopover)
  thickness.addEventListener('click', openPopover)

  undo.addEventListener('click', () => {
    shell.undo()
    closeMenus()
  })

  checkMath.addEventListener('click', () => {
    options.onMathCheck?.()
  })

  copilot.addEventListener('click', () => {
    if (isHidden(panel)) {
      show(panel)
      copilot.setAttribute('aria-pressed', 'true')
      closeMenus()
      return
    }
    hide(panel)
    copilot.setAttribute('aria-pressed', 'false')
  })

  moreButton.addEventListener('click', () => {
    if (isHidden(more)) show(more)
    else hide(more)
    hide(popover)
  })

  scroller.addEventListener('pointerdown', closeMenus)

  return {
    destroy() {
      stopToolSync()
      canvas.destroy()
      root.replaceChildren()
    },
    setFeedback(marks) {
      canvas.setFeedback(marks)
    },
    setMathStatus(status) {
      mathStatus.dataset.state = status.state
      mathStatus.textContent = status.message
    },
    getAutoNeaten() {
      return autoNeaten
    },
  }
}
