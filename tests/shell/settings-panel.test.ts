import { describe, expect, it } from 'vitest'
import {
  createShell,
  defaultPageSettings,
  mountStudyPage,
  SETTINGS_STORAGE_KEY,
  type SettingsStore,
} from '../../src/shell'

interface El {
  tagName: string
  className: string
  type: string
  textContent: string
  innerHTML: string
  dataset: Record<string, string>
  style: Record<string, string>
  parentElement: El | null
  children: El[]
  attrs: Record<string, string>
  listeners: Map<string, Array<() => void>>
  setAttribute(name: string, value: string): void
  getAttribute(name: string): string | null
  hasAttribute(name: string): boolean
  removeAttribute(name: string): void
  addEventListener(type: string, handler: () => void): void
  removeEventListener(): void
  append(...nodes: El[]): void
  replaceChildren(...nodes: El[]): void
  querySelector(selector: string): El | null
  querySelectorAll(selector: string): El[]
  getBoundingClientRect(): { width: number; height: number; left: number; top: number; right: number; bottom: number }
  getContext(kind: string): FakeContext | null
  setPointerCapture(): void
  click(): void
}

interface FakeContext {
  fillStyle: string
  setTransform(): void
  clearRect(): void
  fillRect(): void
  fill(): void
}

function matches(element: El, selector: string): boolean {
  if (selector.startsWith('.')) return element.className.split(/\s+/).includes(selector.slice(1))
  if (selector.startsWith('[')) {
    const parsed = selector.match(/^\[([^=\]]+)="([^"]*)"\]$/)
    if (!parsed) return false
    return element.getAttribute(parsed[1] ?? '') === parsed[2]
  }
  return element.tagName.toLowerCase() === selector.toLowerCase()
}

function hasAncestor(element: El, selector: string): boolean {
  let parent = element.parentElement
  while (parent) {
    if (matches(parent, selector)) return true
    parent = parent.parentElement
  }
  return false
}

function splitSelector(part: string): string[] {
  const tokens: string[] = []
  let current = ''
  let bracket = 0
  for (const char of part.trim()) {
    if (char === '[') bracket += 1
    if (char === ']') bracket = Math.max(0, bracket - 1)
    if (char === ' ' && bracket === 0) {
      if (current) tokens.push(current)
      current = ''
    } else current += char
  }
  if (current) tokens.push(current)
  return tokens
}

function queryAll(root: El, selector: string): El[] {
  const groups = selector.split(',').map((part) => splitSelector(part))
  const found: El[] = []
  const visit = (element: El) => {
    for (const group of groups) {
      const last = group.at(-1) ?? ''
      const head = group.length === 2 ? group[0] : undefined
      if (matches(element, last) && (head === undefined || hasAncestor(element, head))) found.push(element)
    }
    for (const child of element.children) visit(child)
  }
  for (const child of root.children) visit(child)
  return found
}

function createElement(tag: string): El {
  const element: El = {
    tagName: tag.toUpperCase(),
    className: '',
    type: '',
    textContent: '',
    innerHTML: '',
    dataset: {},
    style: {},
    parentElement: null,
    children: [],
    attrs: {},
    listeners: new Map(),
    setAttribute(name, value) {
      this.attrs[name] = value
    },
    getAttribute(name) {
      return this.attrs[name] ?? null
    },
    hasAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attrs, name)
    },
    removeAttribute(name) {
      delete this.attrs[name]
    },
    addEventListener(type, handler) {
      const list = this.listeners.get(type) ?? []
      list.push(handler)
      this.listeners.set(type, list)
    },
    removeEventListener() {},
    append(...nodes) {
      for (const node of nodes) {
        node.parentElement = this
        this.children.push(node)
      }
    },
    replaceChildren(...nodes) {
      this.children = []
      this.append(...nodes)
    },
    querySelector(selector) {
      return queryAll(this, selector)[0] ?? null
    },
    querySelectorAll(selector) {
      return queryAll(this, selector)
    },
    getBoundingClientRect() {
      return { width: 800, height: 600, left: 0, top: 0, right: 800, bottom: 600 }
    },
    getContext(kind) {
      if (this.tagName !== 'CANVAS' || kind !== '2d') return null
      return {
        fillStyle: '',
        setTransform() {},
        clearRect() {},
        fillRect() {},
        fill() {},
        save() {},
        restore() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        arc() {},
        ellipse() {},
        setLineDash() {},
      } as FakeContext
    },
    setPointerCapture() {},
    click() {
      for (const handler of this.listeners.get('click') ?? []) handler()
    },
  }
  return element
}

function memoryStore(): SettingsStore & { writes: number } {
  const data = new Map<string, string>()
  return {
    writes: 0,
    get: (key) => data.get(key) ?? null,
    set(key, value) {
      this.writes += 1
      data.set(key, value)
    },
  }
}

function withPage(run: (root: El, store: ReturnType<typeof memoryStore>) => void): void {
  const previousDocument = globalThis.document
  const previousWindow = globalThis.window
  const previousObserver = globalThis.ResizeObserver
  const previousPath = globalThis.Path2D
  globalThis.document = { createElement } as unknown as Document
  globalThis.window = { devicePixelRatio: 2 } as unknown as Window & typeof globalThis
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  globalThis.Path2D = class {
    moveTo() {}
    quadraticCurveTo() {}
    closePath() {}
  } as unknown as typeof Path2D
  try {
    run(createElement('main'), memoryStore())
  } finally {
    globalThis.document = previousDocument
    globalThis.window = previousWindow
    globalThis.ResizeObserver = previousObserver
    globalThis.Path2D = previousPath
  }
}

describe('settings panel', () => {
  it('opens Settings from More without adding a top-bar icon', () => {
    withPage((root, store) => {
      const page = mountStudyPage(root as unknown as HTMLElement, createShell(), { settingsStore: store })
      const labels = root
        .querySelectorAll('[role="toolbar"] button')
        .map((button) => button.getAttribute('aria-label'))
      expect(labels).toEqual(['Pen', 'Eraser', 'Color', 'Thickness', 'Undo', 'Co-pilot', 'More'])
      expect(root.querySelector('.settings-sheet')?.hasAttribute('hidden')).toBe(true)
      root.querySelector('[aria-label="More"]')?.click()
      root.querySelector('[aria-label="Settings"]')?.click()
      expect(root.querySelector('.settings-sheet')?.hasAttribute('hidden')).toBe(false)
      expect(root.querySelector('.settings-heading')?.textContent).toBe('Paper & Appearance')
      page.destroy()
    })
  })

  it('applies paper, writing, math, and gesture choices and restores them after remount', () => {
    withPage((root, store) => {
      const shell = createShell()
      const page = mountStudyPage(root as unknown as HTMLElement, shell, { settingsStore: store })
      root.querySelector('[aria-label="More"]')?.click()
      root.querySelector('[aria-label="Settings"]')?.click()
      root.querySelector('[aria-label="Paper: Grid"]')?.click()
      root.querySelector('[aria-label="Tone: Soft dark"]')?.click()
      root.querySelector('[aria-label="Spacing: Wide"]')?.click()
      root.querySelector('[aria-label="Stroke: Uniform width"]')?.click()
      root.querySelector('[aria-label="Smoothing: Smooth"]')?.click()
      root.querySelector('[aria-label="Eraser: Large"]')?.click()
      root.querySelector('[aria-label="Delay: Relaxed"]')?.click()
      root.querySelector('[aria-label="Strictness: Balanced"]')?.click()
      root.querySelector('[aria-label="Automatic math checking"]')?.click()
      root.querySelector('[aria-label="Multi-finger gestures"]')?.click()
      expect(page.getSettings()).toMatchObject({
        paperStyle: 'grid',
        paperTone: 'dark',
        paperSpacing: 'wide',
        strokeResponse: 'uniform',
        smoothing: 'smooth',
        eraserSize: 'large',
        neatenDelay: 'relaxed',
        neatenStrictness: 'balanced',
        autoMathCheck: false,
        multiFingerGestures: false,
      })
      expect(page.getAutoMathCheck()).toBe(false)
      expect(page.getAutoNeatenDelayMs()).toBe(900)
      expect(root.querySelector('.study-page')?.dataset.paperStyle).toBe('grid')
      expect(root.querySelector('.study-page')?.dataset.paperTone).toBe('dark')
      page.destroy()

      const restored = mountStudyPage(root as unknown as HTMLElement, createShell(), { settingsStore: store })
      expect(restored.getSettings()).toMatchObject({
        paperStyle: 'grid',
        paperTone: 'dark',
        eraserSize: 'large',
        autoMathCheck: false,
      })
      restored.destroy()
    })
  })

  it('resets settings to defaults without wiping strokes', () => {
    withPage((root, store) => {
      const shell = createShell()
      shell.addStroke(
        [
          { x: 10, y: 10, t: 0 },
          { x: 30, y: 24, t: 12 },
        ],
        { color: '#1c1915', size: 8 },
      )
      const page = mountStudyPage(root as unknown as HTMLElement, shell, { settingsStore: store })
      root.querySelector('[aria-label="More"]')?.click()
      root.querySelector('[aria-label="Settings"]')?.click()
      root.querySelector('[aria-label="Paper: Lined"]')?.click()
      root.querySelector('[aria-label="Reset settings"]')?.click()
      expect(page.getSettings()).toEqual(defaultPageSettings())
      expect(shell.page.strokes).toHaveLength(1)
      expect(store.get(SETTINGS_STORAGE_KEY)).toContain('"paperStyle":"blank"')
      page.destroy()
    })
  })
})
