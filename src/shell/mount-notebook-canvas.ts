import { getStroke } from 'perfect-freehand'
import { drawsInk, pressureOf, tapGesture } from './pointer-policy'
import type { AppShell, Point, Stroke } from './types'

export interface CanvasControls {
  destroy(): void
  redraw(): void
  setTool(tool: 'pen' | 'eraser'): void
  getTool(): 'pen' | 'eraser'
  setInk(ink: { color?: string; size?: number }): void
  getInk(): { color: string; size: number }
  setFingerDraw(on: boolean): void
}

type LiveStroke = {
  pointerId: number
  started: number
  points: Point[]
  drawing: boolean
}

/**
 * Full-page ink surface. Stored strokes survive resize. Pen and mouse draw;
 * touch scrolls unless finger drawing is on. A two-finger tap undoes and a
 * three-finger tap redoes.
 */
export function mountNotebookCanvas(container: HTMLElement, shell: AppShell): CanvasControls {
  const canvas = document.createElement('canvas')
  canvas.className = 'notebook-ink-canvas'
  canvas.setAttribute('aria-label', 'Handwritten notes')
  canvas.setAttribute('role', 'img')
  container.replaceChildren(canvas)

  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot create a drawing surface.')

  let tool: 'pen' | 'eraser' = 'pen'
  let color = '#1c1915'
  let size = 8
  let fingerDraw = false
  const touchIds = new Set<number>()
  let active: LiveStroke | undefined
  let gestureFingers = 0
  let gestureMoved = 0
  let gestureStarted = 0

  const pointFor = (event: PointerEvent, started: number): Point => {
    const bounds = canvas.getBoundingClientRect()
    return {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
      t: Math.max(0, performance.now() - started),
      pressure: pressureOf(event.pressure),
    }
  }

  const syncTouchAction = () => {
    canvas.style.touchAction = fingerDraw ? 'none' : 'pan-y'
  }

  const contentHeight = (viewHeight: number) => {
    let maxY = 0
    for (const stroke of shell.page.strokes) {
      for (const point of stroke.points) maxY = Math.max(maxY, point.y)
    }
    if (active) {
      for (const point of active.points) maxY = Math.max(maxY, point.y)
    }
    return Math.max(viewHeight, Math.ceil(maxY + 280))
  }

  const pathFor = (stroke: Stroke): Path2D | undefined => {
    const outline = getStroke(
      stroke.points.map((point) => [point.x, point.y, point.pressure]),
      {
        size: stroke.size,
        thinning: 0.55,
        smoothing: 0.5,
        streamline: 0.4,
        simulatePressure: stroke.points.every((point) => point.pressure === 0.5),
        last: true,
      },
    )
    const first = outline[0]
    if (!first) return undefined
    const path = new Path2D()
    path.moveTo(first[0], first[1])
    for (let index = 1; index < outline.length; index += 1) {
      const previous = outline[index - 1]
      const current = outline[index]
      if (!previous || !current) continue
      path.quadraticCurveTo(previous[0], previous[1], (previous[0] + current[0]) / 2, (previous[1] + current[1]) / 2)
    }
    path.closePath()
    return path
  }

  const paint = (stroke: Stroke) => {
    const path = pathFor(stroke)
    if (!path) return
    context.fillStyle = stroke.color
    context.fill(path)
  }

  const redraw = () => {
    const view = container.getBoundingClientRect()
    const cssWidth = Math.max(1, Math.round(view.width || 1))
    const cssHeight = contentHeight(Math.max(1, Math.round(view.height || 1)))
    const scale = window.devicePixelRatio || 1
    canvas.style.width = '100%'
    canvas.style.height = `${cssHeight}px`
    canvas.width = Math.round(cssWidth * scale)
    canvas.height = Math.round(cssHeight * scale)
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.clearRect(0, 0, cssWidth, cssHeight)
    for (const stroke of shell.page.strokes) paint(stroke)
    if (active?.drawing && tool === 'pen' && active.points.length > 0) {
      paint({ id: 'live', color, size, points: active.points })
    }
  }

  const hits = (stroke: Stroke, points: readonly Point[], radius: number) => {
    const limit = radius * radius
    for (const left of stroke.points) {
      for (const right of points) {
        const dx = left.x - right.x
        const dy = left.y - right.y
        if (dx * dx + dy * dy <= limit) return true
      }
    }
    return false
  }

  const commit = (points: Point[]) => {
    if (points.length === 0) return
    if (tool === 'eraser') {
      const radius = Math.max(size, 10)
      const ids = shell.page.strokes.filter((stroke) => hits(stroke, points, radius)).map((stroke) => stroke.id)
      shell.removeStrokes(ids)
      return
    }
    shell.addStroke(points, { color, size })
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'touch') touchIds.add(event.pointerId)
    if (event.pointerType === 'touch' && touchIds.size >= 2) {
      if (active?.drawing) {
        active.drawing = false
        active.points = []
      }
      gestureFingers = touchIds.size
      if (gestureStarted === 0) gestureStarted = performance.now()
      redraw()
      return
    }
    if (active) return
    const shouldDraw = drawsInk({
      pointerType: event.pointerType,
      fingerDraw,
      width: event.width || 0,
    })
    if (!shouldDraw) return
    const started = performance.now()
    active = { pointerId: event.pointerId, started, points: [pointFor(event, started)], drawing: true }
    gestureFingers = 0
    gestureMoved = 0
    gestureStarted = started
    canvas.setPointerCapture(event.pointerId)
    event.preventDefault()
    redraw()
  }

  const onPointerMove = (event: PointerEvent) => {
    if (touchIds.size >= 2) {
      gestureMoved += Math.abs(event.movementX) + Math.abs(event.movementY)
      return
    }
    if (!active || event.pointerId !== active.pointerId || !active.drawing) return
    active.points.push(pointFor(event, active.started))
    redraw()
  }

  const finishGesture = () => {
    if (gestureFingers < 2) return
    const kind = tapGesture(gestureFingers, gestureMoved, performance.now() - gestureStarted)
    gestureFingers = 0
    gestureMoved = 0
    gestureStarted = 0
    if (kind === 'undo') shell.undo()
    if (kind === 'redo') shell.redo()
    redraw()
  }

  const onPointerUp = (event: PointerEvent) => {
    touchIds.delete(event.pointerId)
    const wasActive = active?.pointerId === event.pointerId
    if (wasActive && active?.drawing && touchIds.size === 0 && gestureFingers < 2) {
      commit(active.points)
    }
    if (wasActive) active = undefined
    if (touchIds.size === 0) finishGesture()
    redraw()
  }

  const onPointerCancel = (event: PointerEvent) => {
    touchIds.delete(event.pointerId)
    if (active?.pointerId === event.pointerId) active = undefined
    if (touchIds.size === 0) {
      gestureFingers = 0
      gestureMoved = 0
    }
    redraw()
  }

  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerCancel)
  const stopPage = shell.onPageChanged(redraw)
  const resizeObserver = new ResizeObserver(redraw)
  resizeObserver.observe(container)
  syncTouchAction()
  redraw()

  return {
    destroy() {
      stopPage()
      resizeObserver.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerCancel)
    },
    redraw,
    setTool(next) {
      tool = next
    },
    getTool() {
      return tool
    },
    setInk(ink) {
      if (ink.color) color = ink.color
      if (typeof ink.size === 'number' && ink.size > 0) size = ink.size
    },
    getInk() {
      return { color, size }
    },
    setFingerDraw(on) {
      fingerDraw = on
      syncTouchAction()
    },
  }
}
