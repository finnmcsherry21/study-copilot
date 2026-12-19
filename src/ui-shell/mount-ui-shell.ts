import { UI_SHELL_CSS } from './styles'

export const TOP_BAR_TOOLS = [
  'Pen',
  'Eraser',
  'Color',
  'Thickness',
  'Undo',
  'Co-pilot',
  'More',
] as const

export const SUBJECT_MODES = ['math', 'writing', 'plotting', 'coding'] as const

export type SubjectMode = (typeof SUBJECT_MODES)[number]
export type DrawTool = 'pen' | 'eraser'

export interface UiShellInk {
  color: string
  size: number
}

export interface UiShell {
  destroy(): void
  getTool(): DrawTool
  getInk(): UiShellInk
  isCopilotOpen(): boolean
  getSubject(): SubjectMode
  undo(): void
  clear(): void
}

export interface UiShellOptions {
  onMathCheck?: () => void
}

const COLORS = [
  { label: 'Black', value: '#1c1915' },
  { label: 'Blue', value: '#2457d6' },
  { label: 'Red', value: '#d23b3b' },
  { label: 'Green', value: '#1f7a4d' },
] as const

const SIZE_PRESETS = [
  { label: 'Fine', value: 2 },
  { label: 'Medium', value: 8 },
  { label: 'Broad', value: 18 },
] as const

const DEFAULT_INK: UiShellInk = { color: '#1c1915', size: 8 }
const MIN_SIZE = 2
const MAX_SIZE = 30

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

function hide(element: HTMLElement): void {
  element.setAttribute('hidden', '')
}

function show(element: HTMLElement): void {
  element.removeAttribute('hidden')
}

function isHidden(element: HTMLElement): boolean {
  return element.hasAttribute('hidden')
}

function toolButton(label: string, svg: string): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'ui-shell-tool'
  button.setAttribute('aria-label', label)
  button.innerHTML = svg
  return button
}

function clampSize(size: number): number {
  if (!Number.isFinite(size)) return DEFAULT_INK.size
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(size)))
}

/**
 * North-star notebook chrome: a blank full-page canvas, six tools, one More
 * menu, and a co-pilot side panel that starts closed.
 */
export function mountUiShell(root: HTMLElement, options: UiShellOptions = {}): UiShell {
  const page = document.createElement('div')
  page.className = 'ui-shell-page'

  const style = document.createElement('style')
  style.textContent = UI_SHELL_CSS
  page.append(style)

  const bar = document.createElement('header')
  bar.className = 'ui-shell-bar'
  bar.setAttribute('role', 'toolbar')
  bar.setAttribute('aria-label', 'Tools')

  const left = document.createElement('div')
  left.className = 'ui-shell-tools-left'
  const center = document.createElement('div')
  center.className = 'ui-shell-tools-center'
  const right = document.createElement('div')
  right.className = 'ui-shell-tools-right'

  const pen = toolButton('Pen', ICONS.pen)
  const eraser = toolButton('Eraser', ICONS.eraser)
  const colorButton = toolButton('Color', ICONS.color)
  const thickness = toolButton('Thickness', ICONS.thickness)
  const undo = toolButton('Undo', ICONS.undo)
  undo.title = 'Undo last stroke'
  const copilot = toolButton('Co-pilot', ICONS.tutor)
  copilot.setAttribute('aria-pressed', 'false')
  const moreButton = toolButton('More', ICONS.more)

  left.append(pen, eraser)
  center.append(colorButton, thickness)
  right.append(undo, copilot, moreButton)
  bar.append(left, center, right)

  const scroller = document.createElement('div')
  scroller.className = 'ui-shell-scroll'
  const canvas = document.createElement('canvas')
  canvas.className = 'ui-shell-canvas'
  canvas.setAttribute('aria-label', 'Notebook page')
  scroller.append(canvas)

  const popover = document.createElement('div')
  popover.className = 'ui-shell-popover'
  popover.setAttribute('role', 'dialog')
  popover.setAttribute('aria-label', 'Pen options')
  hide(popover)

  let ink: UiShellInk = { ...DEFAULT_INK }
  let tool: DrawTool = 'pen'
  let subject: SubjectMode = 'math'
  let fingerDraw = false
  const history: string[] = ['blank']

  const colorRow = document.createElement('div')
  colorRow.className = 'ui-shell-swatches'
  for (const swatch of COLORS) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'ui-shell-swatch'
    button.setAttribute('aria-label', swatch.label)
    button.style.background = swatch.value
    button.addEventListener('click', () => {
      ink = { ...ink, color: swatch.value }
      colorButton.style.color = swatch.value
      hide(popover)
    })
    colorRow.append(button)
  }

  const sizeRow = document.createElement('div')
  sizeRow.className = 'ui-shell-sizes'
  const sizeButtons: HTMLButtonElement[] = []
  for (const preset of SIZE_PRESETS) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'ui-shell-size'
    button.setAttribute('aria-label', preset.label)
    button.textContent = preset.label
    button.addEventListener('click', () => {
      setSize(preset.value)
      hide(popover)
    })
    sizeButtons.push(button)
    sizeRow.append(button)
  }

  const sliderLabel = document.createElement('label')
  sliderLabel.className = 'ui-shell-slider'
  sliderLabel.textContent = 'Thickness'
  const slider = document.createElement('input')
  slider.type = 'range'
  slider.min = String(MIN_SIZE)
  slider.max = String(MAX_SIZE)
  slider.step = '1'
  slider.value = String(DEFAULT_INK.size)
  slider.setAttribute('aria-label', 'Pen thickness')
  slider.addEventListener('input', () => {
    setSize(Number(slider.value))
  })
  sliderLabel.append(slider)
  popover.append(colorRow, sizeRow, sliderLabel)

  const more = document.createElement('div')
  more.className = 'ui-shell-more'
  more.setAttribute('role', 'menu')
  more.setAttribute('aria-label', 'More')
  hide(more)

  const finger = document.createElement('button')
  finger.type = 'button'
  finger.className = 'ui-shell-menu-item'
  finger.setAttribute('aria-label', 'Draw with finger')
  finger.setAttribute('aria-pressed', 'false')
  finger.textContent = 'Draw with finger'
  finger.addEventListener('click', () => {
    fingerDraw = !fingerDraw
    finger.setAttribute('aria-pressed', fingerDraw ? 'true' : 'false')
    finger.textContent = fingerDraw ? 'Draw with finger: On' : 'Draw with finger'
  })

  const clear = document.createElement('button')
  clear.type = 'button'
  clear.className = 'ui-shell-menu-item'
  clear.setAttribute('aria-label', 'Clear page')
  clear.textContent = 'Clear page'
  clear.addEventListener('click', () => {
    clearPage()
    hide(more)
  })
  more.append(finger, clear)

  const panel = document.createElement('aside')
  panel.className = 'ui-shell-copilot'
  panel.setAttribute('aria-label', 'Co-pilot')
  panel.dataset.subject = 'math'
  hide(panel)

  const heading = document.createElement('p')
  heading.className = 'ui-shell-title'
  heading.textContent = 'Math Check'
  const detail = document.createElement('p')
  detail.className = 'ui-shell-copy'
  detail.textContent =
    'Write two algebra lines, then check them locally. Your handwriting stays on this device.'
  const checkMath = document.createElement('button')
  checkMath.type = 'button'
  checkMath.className = 'ui-shell-check'
  checkMath.textContent = 'Check latest math'
  checkMath.setAttribute('aria-label', 'Check latest math')
  checkMath.addEventListener('click', () => {
    options.onMathCheck?.()
  })

  const subjectLabel = document.createElement('p')
  subjectLabel.className = 'ui-shell-copy'
  subjectLabel.textContent = 'Subject'
  const subjects = document.createElement('div')
  subjects.className = 'ui-shell-subjects'
  const subjectButtons: HTMLButtonElement[] = []
  for (const mode of SUBJECT_MODES) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'ui-shell-subject'
    button.dataset.subject = mode
    button.setAttribute('aria-label', mode)
    button.setAttribute('aria-pressed', mode === 'math' ? 'true' : 'false')
    button.textContent = mode
    button.addEventListener('click', () => {
      subject = mode
      panel.dataset.subject = mode
      for (const item of subjectButtons) {
        item.setAttribute('aria-pressed', item === button ? 'true' : 'false')
      }
    })
    subjectButtons.push(button)
    subjects.append(button)
  }

  const stretch = document.createElement('p')
  stretch.className = 'ui-shell-copy'
  stretch.textContent =
    'Stretch goals: engineering free-body diagrams, circuits, code review, block diagrams, and floor plans.'
  panel.append(heading, detail, checkMath, subjectLabel, subjects, stretch)

  page.append(bar, scroller, popover, more, panel)
  root.replaceChildren(page)

  const closeMenus = () => {
    hide(popover)
    hide(more)
  }

  const reflectTool = () => {
    pen.setAttribute('aria-pressed', tool === 'pen' ? 'true' : 'false')
    eraser.setAttribute('aria-pressed', tool === 'eraser' ? 'true' : 'false')
  }

  const reflectSize = () => {
    slider.value = String(ink.size)
    for (const button of sizeButtons) {
      const preset = SIZE_PRESETS.find((item) => item.label === button.getAttribute('aria-label'))
      button.setAttribute('aria-pressed', preset?.value === ink.size ? 'true' : 'false')
    }
  }

  const setSize = (size: number) => {
    ink = { ...ink, size: clampSize(size) }
    reflectSize()
  }

  const paintBlank = () => {
    const context = canvas.getContext?.('2d')
    if (!context) return
    const width = canvas.width || 1
    const height = canvas.height || 1
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
  }

  const sizeCanvas = () => {
    const width = Math.max(1, Math.floor(scroller.clientWidth || canvas.clientWidth || 800))
    const height = Math.max(1, Math.floor(scroller.clientHeight || canvas.clientHeight || 600))
    canvas.width = width
    canvas.height = height
    paintBlank()
  }

  const clearPage = () => {
    history.length = 0
    history.push('blank')
    paintBlank()
  }

  const undoStroke = () => {
    if (history.length > 1) history.pop()
    paintBlank()
  }

  reflectTool()
  reflectSize()
  colorButton.style.color = ink.color
  sizeCanvas()
  const onResize = () => {
    sizeCanvas()
  }
  if (typeof window !== 'undefined') window.addEventListener('resize', onResize)

  pen.addEventListener('click', () => {
    if (tool === 'pen') {
      if (isHidden(popover)) show(popover)
      else hide(popover)
      hide(more)
      return
    }
    tool = 'pen'
    reflectTool()
    hide(popover)
  })

  eraser.addEventListener('click', () => {
    tool = 'eraser'
    reflectTool()
    closeMenus()
  })

  const openPopover = () => {
    show(popover)
    hide(more)
  }
  colorButton.addEventListener('click', openPopover)
  thickness.addEventListener('click', openPopover)

  undo.addEventListener('click', () => {
    undoStroke()
    closeMenus()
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
      if (typeof window !== 'undefined') window.removeEventListener('resize', onResize)
      root.replaceChildren()
    },
    getTool() {
      return tool
    },
    getInk() {
      return { ...ink }
    },
    isCopilotOpen() {
      return !isHidden(panel)
    },
    getSubject() {
      return subject
    },
    undo() {
      undoStroke()
    },
    clear() {
      clearPage()
    },
  }
}
