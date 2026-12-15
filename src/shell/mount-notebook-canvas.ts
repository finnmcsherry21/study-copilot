import { getStroke } from 'perfect-freehand'
import { drawsInk, pressureOf } from './pointer-policy'
import type { AppShell, Point, Stroke } from './types'

export interface CanvasControls {
  destroy(): void
  redraw(): void
  setTool(tool: 'pen' | 'eraser'): void
  getTool(): 'pen' | 'eraser'
  setInk(ink: { color?: string; size?: number }): void
  getInk(): { color: string; size: number }
}

type LiveStroke = {
  pointerId: number
  started: number
  points: Point[]
  drawing: boolean
}

/**
 * Full-page ink surface. Stored strokes survive resize. It accepts Pencil
 * input only, so a hand resting on the screen can never cancel a live stroke.
 */
export function mountNotebookCanvas(container: HTMLElement, shell: AppShell): CanvasControls {
  const canvas = document.createElement('canvas')
  canvas.className = 'notebook-ink-canvas'
  canvas.setAttribute('aria-label', 'Handwritten notes')
  canvas.setAttribute('role', 'img')
  // Safari otherwise turns a palm contact into a scroll/gesture and may
  // cancel the Pencil pointer before its stroke is stored.
  canvas.style.touchAction = 'none'
  container.replaceChildren(canvas)

  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot create a drawing surface.')

  let tool: 'pen' | 'eraser' = 'pen'
  let color = '#1c1915'
  let size = 8
  let active: LiveStroke | undefined

  const pointFor = (event: PointerEvent, started: number): Point => {
    const bounds = canvas.getBoundingClientRect()
    return {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
      t: Math.max(0, performance.now() - started),
      pressure: pressureOf(event.pressure),
    }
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
    if (active) return
    const shouldDraw = drawsInk({
      pointerType: event.pointerType,
      fingerDraw: false,
      width: event.width || 0,
    })
    if (!shouldDraw) return
    const started = performance.now()
    active = { pointerId: event.pointerId, started, points: [pointFor(event, started)], drawing: true }
    canvas.setPointerCapture(event.pointerId)
    event.preventDefault()
    redraw()
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!active || event.pointerId !== active.pointerId || !active.drawing) return
    const samples = event.getCoalescedEvents?.() ?? [event]
    for (const sample of samples) active.points.push(pointFor(sample, active.started))
    redraw()
  }

  const finishActiveStroke = (event: PointerEvent) => {
    if (active?.pointerId !== event.pointerId) return
    if (active.drawing) commit(active.points)
    active = undefined
    redraw()
  }

  const onPointerUp = (event: PointerEvent) => {
    finishActiveStroke(event)
  }

  const onPointerCancel = (event: PointerEvent) => {
    // Preserve a stroke even if Safari cancels its final pointer event. This
    // is common when a palm brushes the display as a Pencil lifts.
    finishActiveStroke(event)
  }

  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerCancel)
  canvas.addEventListener('lostpointercapture', onPointerCancel)
  const stopPage = shell.onPageChanged(redraw)
  const resizeObserver = new ResizeObserver(redraw)
  resizeObserver.observe(container)
  redraw()

  return {
    destroy() {
      stopPage()
      resizeObserver.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerCancel)
      canvas.removeEventListener('lostpointercapture', onPointerCancel)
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
  }
}
