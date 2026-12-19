import {
  mountNotebookCanvas,
  type CanvasControls,
  type CanvasFeedbackMark,
} from './mount-notebook-canvas'
import {
  adaptedInkColor,
  browserSettingsStore,
  defaultPageSettings,
  loadPageSettings,
  neatenDelayMs,
  patchPageSettings,
  savePageSettings,
  type EraserSize,
  type NeatenDelay,
  type NeatenStrictness,
  type PageSettings,
  type PaperSpacing,
  type PaperStyle,
  type PaperTone,
  type SettingsStore,
  type SmoothingLevel,
  type StrokeResponse,
} from './page-settings'
import type { AppShell } from './types'

export interface StudyPage {
  destroy(): void
  setFeedback(marks: readonly CanvasFeedbackMark[]): void
  setMathStatus(status: MathCheckStatus): void
  getAutoNeaten(): boolean
  getAutoNeatenDelayMs(): number
  getAutoNeatenStrictness(): NeatenStrictness
  getAutoMathCheck(): boolean
  getSettings(): PageSettings
  onSettingsChanged(handler: (settings: PageSettings) => void): () => void
}

export interface StudyPageOptions {
  onMathCheck?: () => void
  settingsStore?: SettingsStore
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

function choiceButton(label: string): HTMLButtonElement {
  const button = toolButton(label, label)
  button.className = 'settings-choice'
  button.textContent = label
  return button
}

function section(title: string): HTMLElement {
  const block = document.createElement('section')
  block.className = 'settings-section'
  const heading = document.createElement('h2')
  heading.className = 'settings-heading'
  heading.textContent = title
  block.append(heading)
  return block
}

function choiceRow(): HTMLElement {
  const row = document.createElement('div')
  row.className = 'settings-choices'
  return row
}

/**
 * Blank handwriting page. The only chrome is the top bar: pen, eraser, color,
 * thickness, undo, co-pilot, and one More menu for everything else.
 */
export function mountStudyPage(root: HTMLElement, shell: AppShell, options: StudyPageOptions = {}): StudyPage {
  const store = options.settingsStore ?? browserSettingsStore()
  let settings = loadPageSettings(store)
  const listeners = new Set<(settings: PageSettings) => void>()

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

  const settingsItem = toolButton('Settings', 'Settings')
  settingsItem.className = 'menu-item'
  settingsItem.textContent = 'Settings'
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
  more.append(settingsItem, redo, clear)

  const sheet = document.createElement('aside')
  sheet.className = 'settings-sheet'
  sheet.setAttribute('role', 'dialog')
  sheet.setAttribute('aria-label', 'Settings')
  hide(sheet)

  const sheetTitle = document.createElement('p')
  sheetTitle.className = 'settings-title'
  sheetTitle.textContent = 'Settings'
  const sheetCopy = document.createElement('p')
  sheetCopy.className = 'settings-copy'
  sheetCopy.textContent = 'Changes apply immediately and stay on this device.'
  const closeSettings = toolButton('Close settings', 'Done')
  closeSettings.className = 'settings-close'
  closeSettings.textContent = 'Done'

  const paperSection = section('Paper & Appearance')
  const styleRow = choiceRow()
  const toneRow = choiceRow()
  const spacingRow = choiceRow()
  const styleButtons = bindChoices<PaperStyle>(styleRow, [
    ['blank', 'Blank', 'Paper: Blank'],
    ['lined', 'Lined', 'Paper: Lined'],
    ['grid', 'Grid', 'Paper: Grid'],
    ['dot', 'Dot grid', 'Paper: Dot grid'],
  ], (paperStyle) => applyPatch({ paperStyle }))
  const toneButtons = bindChoices<PaperTone>(toneRow, [
    ['white', 'White', 'Tone: White'],
    ['cream', 'Warm cream', 'Tone: Warm cream'],
    ['dark', 'Soft dark', 'Tone: Soft dark'],
  ], (paperTone) => applyPatch({ paperTone }))
  const spacingButtons = bindChoices<PaperSpacing>(spacingRow, [
    ['tight', 'Tight', 'Spacing: Tight'],
    ['normal', 'Normal', 'Spacing: Normal'],
    ['wide', 'Wide', 'Spacing: Wide'],
  ], (paperSpacing) => applyPatch({ paperSpacing }))
  paperSection.append(label('Paper style'), styleRow, label('Paper tone'), toneRow, label('Grid / line spacing'), spacingRow)

  const writingSection = section('Writing & Eraser')
  const finger = toggleButton('Draw with finger')
  finger.addEventListener('click', () => applyPatch({ fingerDraw: !settings.fingerDraw }))
  const responseRow = choiceRow()
  const smoothingRow = choiceRow()
  const eraserRow = choiceRow()
  const responseButtons = bindChoices<StrokeResponse>(responseRow, [
    ['natural', 'Natural', 'Stroke: Natural'],
    ['uniform', 'Uniform width', 'Stroke: Uniform width'],
  ], (strokeResponse) => applyPatch({ strokeResponse }))
  const smoothingButtons = bindChoices<SmoothingLevel>(smoothingRow, [
    ['crisp', 'Crisp', 'Smoothing: Crisp'],
    ['balanced', 'Balanced', 'Smoothing: Balanced'],
    ['smooth', 'Smooth', 'Smoothing: Smooth'],
  ], (smoothing) => applyPatch({ smoothing }))
  const eraserButtons = bindChoices<EraserSize>(eraserRow, [
    ['small', 'Small', 'Eraser: Small'],
    ['medium', 'Medium', 'Eraser: Medium'],
    ['large', 'Large', 'Eraser: Large'],
  ], (eraserSize) => applyPatch({ eraserSize }))
  writingSection.append(
    finger,
    label('Stroke response'),
    responseRow,
    label('Smoothing'),
    smoothingRow,
    label('Eraser size'),
    eraserRow,
  )

  const mathSection = section('Smart Math & Auto-neaten')
  const autoNeatenButton = toggleButton('Auto-neaten')
  autoNeatenButton.addEventListener('click', () => applyPatch({ autoNeaten: !settings.autoNeaten }))
  const delayRow = choiceRow()
  const strictnessRow = choiceRow()
  const delayButtons = bindChoices<NeatenDelay>(delayRow, [
    ['fast', 'Fast', 'Delay: Fast'],
    ['normal', 'Normal', 'Delay: Normal'],
    ['relaxed', 'Relaxed', 'Delay: Relaxed'],
  ], (neatenDelay) => applyPatch({ neatenDelay }))
  const strictnessButtons = bindChoices<NeatenStrictness>(strictnessRow, [
    ['conservative', 'Conservative', 'Strictness: Conservative'],
    ['balanced', 'Balanced', 'Strictness: Balanced'],
  ], (neatenStrictness) => applyPatch({ neatenStrictness }))
  const autoMathButton = toggleButton('Automatic math checking')
  autoMathButton.addEventListener('click', () => applyPatch({ autoMathCheck: !settings.autoMathCheck }))
  mathSection.append(
    autoNeatenButton,
    label('Pause delay'),
    delayRow,
    label('Strictness'),
    strictnessRow,
    autoMathButton,
  )

  const gestureSection = section('Gestures & Reset')
  const gesturesButton = toggleButton('Multi-finger gestures')
  gesturesButton.addEventListener('click', () =>
    applyPatch({ multiFingerGestures: !settings.multiFingerGestures }),
  )
  const reset = toolButton('Reset settings', 'Reset settings')
  reset.className = 'settings-reset'
  reset.textContent = 'Reset settings to defaults'
  reset.addEventListener('click', () => {
    applySettings(defaultPageSettings())
  })
  const resetNote = document.createElement('p')
  resetNote.className = 'settings-copy'
  resetNote.textContent = 'Reset restores these controls. It does not clear the page.'
  gestureSection.append(gesturesButton, reset, resetNote)

  sheet.append(
    sheetTitle,
    closeSettings,
    sheetCopy,
    paperSection,
    writingSection,
    mathSection,
    gestureSection,
  )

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

  page.append(bar, scroller, popover, more, sheet, panel)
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

  const paintChrome = () => {
    page.dataset.paperStyle = settings.paperStyle
    page.dataset.paperTone = settings.paperTone
    page.dataset.paperSpacing = settings.paperSpacing
    page.dataset.eraserSize = settings.eraserSize
    page.dataset.smoothing = settings.smoothing
    page.dataset.strokeResponse = settings.strokeResponse
    page.dataset.autoMathCheck = settings.autoMathCheck ? 'on' : 'off'
    page.dataset.gestures = settings.multiFingerGestures ? 'on' : 'off'
    pressChoices(styleButtons, settings.paperStyle)
    pressChoices(toneButtons, settings.paperTone)
    pressChoices(spacingButtons, settings.paperSpacing)
    pressChoices(responseButtons, settings.strokeResponse)
    pressChoices(smoothingButtons, settings.smoothing)
    pressChoices(eraserButtons, settings.eraserSize)
    pressChoices(delayButtons, settings.neatenDelay)
    pressChoices(strictnessButtons, settings.neatenStrictness)
    reflectToggle(finger, 'Draw with finger', settings.fingerDraw)
    reflectToggle(autoNeatenButton, 'Auto-neaten', settings.autoNeaten)
    reflectToggle(autoMathButton, 'Automatic math checking', settings.autoMathCheck)
    reflectToggle(gesturesButton, 'Multi-finger gestures', settings.multiFingerGestures)
  }

  const applySettings = (next: PageSettings) => {
    settings = next
    const ink = canvas.getInk()
    const adapted = adaptedInkColor(ink.color, settings.paperTone)
    canvas.setPageSettings(settings)
    if (adapted !== ink.color) {
      canvas.setInk({ color: adapted })
      colorButton.style.color = adapted
    } else {
      colorButton.style.color = ink.color
    }
    paintChrome()
    savePageSettings(store, settings)
    for (const listener of listeners) listener({ ...settings })
  }

  const applyPatch = (patch: Partial<PageSettings>) => {
    applySettings(patchPageSettings(settings, patch))
  }

  applySettings(settings)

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
      hide(sheet)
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

  settingsItem.addEventListener('click', () => {
    hide(more)
    hide(panel)
    copilot.setAttribute('aria-pressed', 'false')
    show(sheet)
  })
  closeSettings.addEventListener('click', () => hide(sheet))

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
      return settings.autoNeaten
    },
    getAutoNeatenDelayMs() {
      return neatenDelayMs(settings.neatenDelay)
    },
    getAutoNeatenStrictness() {
      return settings.neatenStrictness
    },
    getAutoMathCheck() {
      return settings.autoMathCheck
    },
    getSettings() {
      return { ...settings }
    },
    onSettingsChanged(handler) {
      listeners.add(handler)
      return () => {
        listeners.delete(handler)
      }
    },
  }
}

function label(text: string): HTMLElement {
  const item = document.createElement('p')
  item.className = 'settings-label'
  item.textContent = text
  return item
}

function toggleButton(name: string): HTMLButtonElement {
  const button = toolButton(name, name)
  button.className = 'settings-toggle'
  return button
}

function reflectToggle(button: HTMLButtonElement, name: string, on: boolean): void {
  button.setAttribute('aria-pressed', on ? 'true' : 'false')
  button.textContent = on ? `${name}: On` : `${name}: Off`
}

function bindChoices<T extends string>(
  row: HTMLElement,
  choices: ReadonlyArray<readonly [T, string, string]>,
  onPick: (value: T) => void,
): Map<T, HTMLButtonElement> {
  const buttons = new Map<T, HTMLButtonElement>()
  for (const [value, text, aria] of choices) {
    const button = choiceButton(text)
    button.setAttribute('aria-label', aria)
    button.addEventListener('click', () => onPick(value))
    row.append(button)
    buttons.set(value, button)
  }
  return buttons
}

function pressChoices<T extends string>(buttons: Map<T, HTMLButtonElement>, current: T): void {
  for (const [value, button] of buttons) {
    button.setAttribute('aria-pressed', value === current ? 'true' : 'false')
  }
}
