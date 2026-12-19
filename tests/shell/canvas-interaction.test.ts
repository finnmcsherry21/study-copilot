import { describe, expect, it } from 'vitest'
import { createShell, mountNotebookCanvas } from '../../src/shell'

type Listener = (event: PointerEvent) => void

interface FakeCanvas {
  className: string
  style: Record<string, string>
  width: number
  height: number
  dataset: Record<string, string>
  listeners: Map<string, Listener[]>
  clears: number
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
  const canvas: FakeCanvas = {
    className: '',
    style: {},
    width: 0,
    height: 0,
    dataset: {},
    listeners,
    clears: 0,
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
      if (kind !== '2d') return null
      return {
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 0,
        globalAlpha: 1,
        setTransform() {},
        clearRect() {
          canvas.clears += 1
        },
        fillRect() {},
        fill() {},
        save() {},
        restore() {},
        setLineDash() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        arc() {},
        ellipse() {},
        stroke() {},
      } as unknown as CanvasRenderingContext2D
    },
    getBoundingClientRect() {
      return { x: 0, y: 0, left: 0, top: 0, right: 1024, bottom: 720, width: 1024, height: 720, toJSON() {} }
    },
    setPointerCapture() {},
  }
  return canvas
}

function pointer(
  pointerType: string,
  pointerId: number,
  x: number,
  y: number,
  width = 1,
): PointerEvent {
  return {
    pointerId,
    pointerType,
    clientX: x,
    clientY: y,
    width,
    pressure: pointerType === 'pen' ? 0.7 : 0.5,
    button: 0,
    buttons: 1,
    preventDefault() {},
    getCoalescedEvents() {
      return []
    },
  } as unknown as PointerEvent
}

function pen(pointerId: number, x: number, y: number): PointerEvent {
  return pointer('pen', pointerId, x, y)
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

  it('keeps pointer-move samples when the browser reports no coalesced events', () => {
    const environment = installCanvasEnvironment()
    try {
      const shell = createShell()
      const controls = mountNotebookCanvas(environment.container, shell)
      environment.canvas.dispatch('pointerdown', pen(1, 20, 20))
      environment.canvas.dispatch('pointermove', pen(1, 40, 36))
      environment.canvas.dispatch('pointermove', pen(1, 58, 22))
      environment.canvas.dispatch('pointerup', pen(1, 70, 20))
      expect(shell.page.strokes[0]?.points.length).toBeGreaterThan(2)
      controls.destroy()
    } finally {
      environment.restore()
    }
  })

  it('lets a mouse write and keeps a resting palm from inking', () => {
    const environment = installCanvasEnvironment()
    try {
      const shell = createShell()
      const controls = mountNotebookCanvas(environment.container, shell)
      environment.canvas.dispatch('pointerdown', pointer('mouse', 4, 30, 30))
      environment.canvas.dispatch('pointermove', pointer('mouse', 4, 54, 48))
      environment.canvas.dispatch('pointerup', pointer('mouse', 4, 70, 30))
      environment.canvas.dispatch('pointerdown', pointer('touch', 5, 90, 90, 120))
      environment.canvas.dispatch('pointerup', pointer('touch', 5, 90, 90, 120))
      expect(shell.page.strokes).toHaveLength(1)
      controls.destroy()
    } finally {
      environment.restore()
    }
  })

  it('draws with a finger only after finger drawing is turned on', () => {
    const environment = installCanvasEnvironment()
    try {
      const shell = createShell()
      const controls = mountNotebookCanvas(environment.container, shell)
      environment.canvas.dispatch('pointerdown', pointer('touch', 6, 40, 40, 12))
      environment.canvas.dispatch('pointermove', pointer('touch', 6, 70, 60, 12))
      environment.canvas.dispatch('pointerup', pointer('touch', 6, 90, 40, 12))
      expect(shell.page.strokes).toHaveLength(0)
      controls.setFingerDraw(true)
      environment.canvas.dispatch('pointerdown', pointer('touch', 7, 40, 80, 12))
      environment.canvas.dispatch('pointermove', pointer('touch', 7, 70, 100, 12))
      environment.canvas.dispatch('pointerup', pointer('touch', 7, 90, 80, 12))
      expect(shell.page.strokes).toHaveLength(1)
      controls.destroy()
    } finally {
      environment.restore()
    }
  })

  it('erases a stroke, then restores it with undo', () => {
    const environment = installCanvasEnvironment()
    try {
      const shell = createShell()
      const controls = mountNotebookCanvas(environment.container, shell)
      environment.canvas.dispatch('pointerdown', pen(1, 40, 40))
      environment.canvas.dispatch('pointermove', pen(1, 80, 70))
      environment.canvas.dispatch('pointerup', pen(1, 100, 40))
      expect(shell.page.strokes).toHaveLength(1)
      controls.setTool('eraser')
      environment.canvas.dispatch('pointerdown', pen(2, 70, 55))
      environment.canvas.dispatch('pointermove', pen(2, 72, 56))
      environment.canvas.dispatch('pointerup', pen(2, 74, 55))
      expect(shell.page.strokes).toHaveLength(0)
      expect(shell.undo()).toBe(true)
      expect(shell.page.strokes).toHaveLength(1)
      expect(shell.redo()).toBe(true)
      expect(shell.page.strokes).toHaveLength(0)
      controls.destroy()
    } finally {
      environment.restore()
    }
  })

  it('changes paper, eraser reach, and gestures from page settings', () => {
    const environment = installCanvasEnvironment()
    try {
      const shell = createShell()
      const controls = mountNotebookCanvas(environment.container, shell)
      controls.setPageSettings({
        ...controls.getPageSettings(),
        paperStyle: 'lined',
        paperTone: 'cream',
        paperSpacing: 'tight',
        eraserSize: 'small',
      })
      expect(environment.canvas.dataset.paperStyle).toBe('lined')
      expect(environment.canvas.dataset.paperTone).toBe('cream')
      environment.canvas.dispatch('pointerdown', pen(1, 20, 40))
      environment.canvas.dispatch('pointermove', pen(1, 80, 40))
      environment.canvas.dispatch('pointerup', pen(1, 90, 40))
      expect(shell.page.strokes).toHaveLength(1)
      controls.setTool('eraser')
      environment.canvas.dispatch('pointerdown', pen(2, 50, 62))
      environment.canvas.dispatch('pointerup', pen(2, 50, 62))
      expect(shell.page.strokes).toHaveLength(1)
      controls.setPageSettings({ ...controls.getPageSettings(), eraserSize: 'large' })
      environment.canvas.dispatch('pointerdown', pen(3, 50, 62))
      environment.canvas.dispatch('pointerup', pen(3, 50, 62))
      expect(shell.page.strokes).toHaveLength(0)
      expect(shell.undo()).toBe(true)

      environment.canvas.dispatch('pointerdown', pointer('touch', 11, 40, 40, 12))
      environment.canvas.dispatch('pointerdown', pointer('touch', 12, 70, 42, 12))
      environment.canvas.dispatch('pointerup', pointer('touch', 11, 40, 40, 12))
      environment.canvas.dispatch('pointerup', pointer('touch', 12, 70, 42, 12))
      expect(shell.page.strokes).toHaveLength(0)

      shell.addStroke(
        [
          { x: 12, y: 12, t: 0, pressure: 0.5 },
          { x: 28, y: 30, t: 10, pressure: 0.5 },
        ],
        { color: '#1c1915', size: 8 },
      )
      controls.setPageSettings({ ...controls.getPageSettings(), multiFingerGestures: false })
      environment.canvas.dispatch('pointerdown', pointer('touch', 13, 40, 40, 12))
      environment.canvas.dispatch('pointerdown', pointer('touch', 14, 70, 42, 12))
      environment.canvas.dispatch('pointerup', pointer('touch', 13, 40, 40, 12))
      environment.canvas.dispatch('pointerup', pointer('touch', 14, 70, 42, 12))
      expect(shell.page.strokes).toHaveLength(1)
      controls.destroy()
    } finally {
      environment.restore()
    }
  })

  it('paints live Pencil ink without clearing the stored page on every move', () => {
    const environment = installCanvasEnvironment()
    try {
      const shell = createShell()
      const controls = mountNotebookCanvas(environment.container, shell)
      environment.canvas.dispatch('pointerdown', pen(1, 20, 20))
      environment.canvas.dispatch('pointermove', pen(1, 40, 40))
      environment.canvas.dispatch('pointerup', pen(1, 60, 20))
      const clearsAfterFirst = environment.canvas.clears
      environment.canvas.dispatch('pointerdown', pen(2, 80, 20))
      const clearsAtDown = environment.canvas.clears
      environment.canvas.dispatch('pointermove', pen(2, 100, 44))
      environment.canvas.dispatch('pointermove', pen(2, 120, 24))
      expect(environment.canvas.clears).toBe(clearsAtDown)
      environment.canvas.dispatch('pointerup', pen(2, 130, 20))
      expect(environment.canvas.clears).toBeGreaterThan(clearsAfterFirst)
      controls.destroy()
    } finally {
      environment.restore()
    }
  })
})
