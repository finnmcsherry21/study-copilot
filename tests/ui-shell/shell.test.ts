import { describe, expect, it } from 'vitest'
import { mountUiShell, SUBJECT_MODES, TOP_BAR_TOOLS } from '../../src/ui-shell'

interface El {
  tagName: string
  className: string
  type: string
  textContent: string
  innerHTML: string
  title: string
  min: string
  max: string
  step: string
  value: string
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
  append(...nodes: El[]): void
  replaceChildren(...nodes: El[]): void
  querySelector(selector: string): El | null
  querySelectorAll(selector: string): El[]
  clientWidth: number
  clientHeight: number
  width: number
  height: number
  getContext(kind: string): FakeContext | null
  click(): void
}

interface FakeContext {
  fillStyle: string
  fillRect(): void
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

function splitSelector(selector: string): string[] {
  const parts: string[] = []
  let current = ''
  let quote: string | null = null
  for (const char of selector.trim()) {
    if (quote) {
      current += char
      if (char === quote) quote = null
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      current += char
      continue
    }
    if (/\s/.test(char)) {
      if (current) parts.push(current)
      current = ''
      continue
    }
    current += char
  }
  if (current) parts.push(current)
  return parts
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
    title: '',
    min: '',
    max: '',
    step: '',
    value: '',
    clientWidth: 800,
    clientHeight: 600,
    width: 300,
    height: 150,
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
    getContext(kind) {
      if (this.tagName !== 'CANVAS' || kind !== '2d') return null
      return {
        fillStyle: '',
        fillRect() {},
      }
    },
    click() {
      for (const handler of this.listeners.get('click') ?? []) handler()
    },
  }
  return element
}

function withDom(run: () => void): void {
  const previousDocument = globalThis.document
  globalThis.document = { createElement } as unknown as Document
  try {
    run()
  } finally {
    globalThis.document = previousDocument
  }
}

function textInputs(root: El): El[] {
  return root.querySelectorAll('input, textarea, select').filter((element) => {
    if (element.tagName === 'TEXTAREA' || element.tagName === 'SELECT') return true
    return element.type !== 'range'
  })
}

describe('north-star ui shell', () => {
  it('mounts a blank canvas and only the six tools plus More', () => {
    withDom(() => {
      const root = createElement('main')
      mountUiShell(root as unknown as HTMLElement)
      const labels = root
        .querySelectorAll('[role="toolbar"] button')
        .map((button) => button.getAttribute('aria-label'))
      expect(labels).toEqual([...TOP_BAR_TOOLS])
      const canvas = root.querySelector('canvas')
      expect(canvas?.className).toBe('ui-shell-canvas')
      expect(canvas?.width).toBe(800)
      expect(canvas?.height).toBe(600)
      expect(root.querySelector('.ui-shell-page')).not.toBeNull()
      expect(textInputs(root)).toEqual([])
      expect(root.querySelectorAll('textarea, select')).toEqual([])
    })
  })

  it('keeps the co-pilot closed until it is toggled open as a side panel', () => {
    withDom(() => {
      const root = createElement('main')
      let checks = 0
      const shell = mountUiShell(root as unknown as HTMLElement, {
        onMathCheck() {
          checks += 1
        },
      })
      const panel = root.querySelector('.ui-shell-copilot')
      expect(shell.isCopilotOpen()).toBe(false)
      expect(panel?.hasAttribute('hidden')).toBe(true)
      expect(root.querySelector('[aria-label="Co-pilot"]')?.getAttribute('aria-pressed')).toBe('false')

      root.querySelector('[aria-label="Co-pilot"]')?.click()
      expect(shell.isCopilotOpen()).toBe(true)
      expect(panel?.hasAttribute('hidden')).toBe(false)
      expect(panel?.getAttribute('aria-label')).toBe('Co-pilot')
      expect(root.querySelector('.ui-shell-title')?.textContent).toBe('Math Check')
      root.querySelector('.ui-shell-check')?.click()
      expect(checks).toBe(1)

      const modes = root
        .querySelectorAll('.ui-shell-subject')
        .map((button) => button.getAttribute('aria-label'))
      expect(modes).toEqual([...SUBJECT_MODES])
      expect(shell.getSubject()).toBe('math')
      root.querySelector('[aria-label="plotting"]')?.click()
      expect(shell.getSubject()).toBe('plotting')
      expect(panel?.dataset.subject).toBe('plotting')

      root.querySelector('[aria-label="Co-pilot"]')?.click()
      expect(shell.isCopilotOpen()).toBe(false)
      expect(panel?.hasAttribute('hidden')).toBe(true)
    })
  })

  it('opens color and thickness from the pen, the color icon, and the thickness icon', () => {
    withDom(() => {
      const root = createElement('main')
      const shell = mountUiShell(root as unknown as HTMLElement)
      const popover = root.querySelector('.ui-shell-popover')
      expect(popover?.hasAttribute('hidden')).toBe(true)

      root.querySelector('[aria-label="Pen"]')?.click()
      expect(popover?.hasAttribute('hidden')).toBe(false)
      expect(root.querySelectorAll('.ui-shell-swatch').map((button) => button.getAttribute('aria-label'))).toEqual([
        'Black',
        'Blue',
        'Red',
        'Green',
      ])
      const slider = root.querySelector('input')
      expect(slider?.type).toBe('range')
      expect(slider?.min).toBe('2')
      expect(slider?.max).toBe('30')
      expect(slider?.value).toBe('8')

      root.querySelector('[aria-label="Blue"]')?.click()
      expect(shell.getInk().color).toBe('#2457d6')
      expect(popover?.hasAttribute('hidden')).toBe(true)

      root.querySelector('[aria-label="Color"]')?.click()
      expect(popover?.hasAttribute('hidden')).toBe(false)
      root.querySelector('[aria-label="Broad"]')?.click()
      expect(shell.getInk().size).toBe(18)
      expect(popover?.hasAttribute('hidden')).toBe(true)

      root.querySelector('[aria-label="Thickness"]')?.click()
      expect(popover?.hasAttribute('hidden')).toBe(false)
      expect(textInputs(root)).toEqual([])
    })
  })

  it('keeps leftover actions in More and leaves stretch modes off the bar', () => {
    withDom(() => {
      const root = createElement('main')
      const shell = mountUiShell(root as unknown as HTMLElement)
      expect(root.querySelector('.ui-shell-more')?.hasAttribute('hidden')).toBe(true)
      root.querySelector('[aria-label="More"]')?.click()
      expect(root.querySelector('.ui-shell-more')?.hasAttribute('hidden')).toBe(false)
      expect(root.querySelector('[aria-label="Clear page"]')?.textContent).toBe('Clear page')
      expect(root.querySelector('[aria-label="Draw with finger"]')).not.toBeNull()

      const pageText = [
        ...root.querySelectorAll('button, p'),
      ]
        .map((element) => `${element.getAttribute('aria-label') ?? ''} ${element.textContent}`)
        .join(' ')
      expect(pageText).not.toMatch(/sample problem|quiz|multiple.choice|type the previous/i)
      expect(root.querySelector('[role="toolbar"] [aria-label="Engineering"]')).toBeNull()
      expect(root.querySelector('[role="toolbar"] [aria-label="Circuits"]')).toBeNull()

      root.querySelector('[aria-label="Eraser"]')?.click()
      expect(shell.getTool()).toBe('eraser')
      root.querySelector('[aria-label="Undo"]')?.click()
      expect(shell.getTool()).toBe('eraser')
      shell.clear()
      expect(textInputs(root)).toEqual([])
    })
  })
})
