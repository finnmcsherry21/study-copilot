import { describe, expect, it } from 'vitest'
import { createShell, mountNotebookCanvas } from '../../src/shell'

type Listener = (event: PointerEvent) => void

interface FakeCanvas {
  className: string
  style: Record<string, string>
  width: number
  height: number
  listeners: Map<string, Listener[]>
  setAttribute(): void
  addEventListener(type: string, listener: Listener): void
  removeEventListener(type: string, listener: Listener): void
  dispatch(type: string, event: PointerEvent): void
  getContext(kind: string): CanvasRenderingContext2D | null
  getBoundingClientRect(): DOMRect
  setPointerCapture(): void
}

function createCanvas(): FakeCanvas {
  const listeners = new Map<string, Listener[]>()
  const context = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    globalAlpha: 1,
    setTransform() {},
    clearRect() {},
    fill() {},
    save() {},
    restore() {},
    setLineDash() {},
    beginPath() {},
    arc() {},
    stroke() {},
  } as unknown as CanvasRenderingContext2D
  return {
    className: '',
    style: {},
    width: 0,
    height: 0,
    listeners,
    setAttribute() {},
    addEventListener(type, listener) {
      const current = listeners.get(type) ?? []
      current.push(listener)
      listeners.set(type, current)
    },
    removeEventListener(type, listener) {
      listeners.set(
        type,
        (listeners.get(type) ?? []).filter((item) => item !== listener),
      )
    },
    dispatch(type, event) {
      for (const listener of listeners.get(type) ?? []) listener(event)
    },
    getContext(kind) {
      return kind === '2d' ? context : null
    },
    getBoundingClientRect() {
      return { x: 0, y: 0, left: 0, top: 0, right: 1024, bottom: 720, width: 1024, height: 720, toJSON() {} }
    },
    setPointerCapture() {},
  }
}

function pen(pointerId: number, x: number, y: number): PointerEvent {
  return {
    pointerId,
    pointerType: 'pen',
    clientX: x,
    clientY: y,
    width: 1,
    pressure: 0.7,
    button: 0,
    buttons: 1,
    preventDefault() {},
    getCoalescedEvents() {
      return []
    },
  } as unknown as PointerEvent
}

function installCanvasEnvironment() {
  const previousDocument = globalThis.document
  const previousWindow = globalThis.window
  const previousObserver = globalThis.ResizeObserver
  const previousPath = globalThis.Path2D
  const canvas = createCanvas()
  const windowListeners = new Map<string, Listener[]>()

  globalThis.document = {
    createElement(tag: string) {
      if (tag !== 'canvas') throw new Error(`Unexpected element ${tag}`)
      return canvas
    },
  } as unknown as Document
  globalThis.window = {
    devicePixelRatio: 2,
    addEventListener(type: string, listener: Listener) {
      const current = windowListeners.get(type) ?? []
      current.push(listener)
      windowListeners.set(type, current)
    },
    removeEventListener(type: string, listener: Listener) {
      windowListeners.set(
        type,
        (windowListeners.get(type) ?? []).filter((item) => item !== listener),
      )
    },
  } as unknown as Window & typeof globalThis
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  globalThis.Path2D = class {
    moveTo() {}
    quadraticCurveTo() {}
    closePath() {}
  } as unknown as typeof Path2D

  const container = {
    scrollLeft: 0,
    scrollTop: 0,
    replaceChildren() {},
    getBoundingClientRect() {
      return { x: 0, y: 0, left: 0, top: 0, right: 1024, bottom: 720, width: 1024, height: 720, toJSON() {} }
    },
  } as unknown as HTMLElement

  return {
    canvas,
    container,
    restore() {
      globalThis.document = previousDocument
      globalThis.window = previousWindow
      globalThis.ResizeObserver = previousObserver
      globalThis.Path2D = previousPath
    },
  }
}

describe('Pencil writing interaction', () => {
  it('stores rapid consecutive letters without a delay between Pencil strokes', () => {
    const environment = installCanvasEnvironment()
    try {
      const shell = createShell()
      const controls = mountNotebookCanvas(environment.container, shell)

      for (const pointerId of [1, 2, 3]) {
        environment.canvas.dispatch('pointerdown', pen(pointerId, pointerId * 20, 20))
        environment.canvas.dispatch('pointermove', pen(pointerId, pointerId * 20 + 12, 32))
        environment.canvas.dispatch('pointerup', pen(pointerId, pointerId * 20 + 18, 18))
      }

      expect(shell.page.strokes).toHaveLength(3)
      controls.destroy()
    } finally {
      environment.restore()
    }
  })

  it('recovers the last letter when Safari misses its Pencil end event', () => {
    const environment = installCanvasEnvironment()
    try {
      const shell = createShell()
      const controls = mountNotebookCanvas(environment.container, shell)

      environment.canvas.dispatch('pointerdown', pen(1, 20, 20))
      environment.canvas.dispatch('pointermove', pen(1, 34, 38))
      // No pointerup arrives for pointer 1. The next real Pencil contact must
      // finish it rather than making the student wait or lose the new letter.
      environment.canvas.dispatch('pointerdown', pen(2, 60, 20))
      environment.canvas.dispatch('pointermove', pen(2, 76, 38))
      environment.canvas.dispatch('pointerup', pen(2, 82, 20))

      expect(shell.page.strokes).toHaveLength(2)
      controls.destroy()
    } finally {
      environment.restore()
    }
  })
})
