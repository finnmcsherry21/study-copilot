import type { AppShell, Point, Stroke } from './types'

/**
 * Mounts the notebook's base ink surface. Annotation and tutor layers belong
 * to their own modules and can be placed above this canvas by an integration
 * task.
 */
export function mountNotebookCanvas(container: HTMLElement, shell: AppShell): () => void {
  const canvas = document.createElement('canvas')
  canvas.className = 'notebook-ink-canvas'
  canvas.setAttribute('aria-label', 'Handwritten notes area')
  canvas.setAttribute('role', 'img')
  canvas.style.touchAction = 'none'
  container.replaceChildren(canvas)

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('This browser cannot create a drawing surface.')
  }

  let activePointerId: number | undefined
  let activePoints: Point[] = []
  let strokeStartedAt = 0

  const pointFor = (event: PointerEvent): Point => {
    const bounds = canvas.getBoundingClientRect()
    return {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
      t: Math.max(0, performance.now() - strokeStartedAt),
    }
  }

  const configureInk = () => {
    context.strokeStyle = '#1c1915'
    context.fillStyle = '#1c1915'
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.lineWidth = 2.2
  }

  const drawDot = (point: Point) => {
    configureInk()
    context.beginPath()
    context.arc(point.x, point.y, context.lineWidth / 2, 0, Math.PI * 2)
    context.fill()
  }

  const drawSegment = (from: Point, to: Point) => {
    configureInk()
    context.beginPath()
    context.moveTo(from.x, from.y)
    context.lineTo(to.x, to.y)
    context.stroke()
  }

  const drawStroke = (stroke: Stroke) => {
    const [first, ...rest] = stroke.points
    if (!first) return
    drawDot(first)
    let previous = first
    for (const point of rest) {
      drawSegment(previous, point)
      previous = point
    }
  }

  const redraw = () => {
    const bounds = canvas.getBoundingClientRect()
    const width = Math.max(1, Math.round(bounds.width))
    const height = Math.max(1, Math.round(bounds.height))
    const scale = window.devicePixelRatio || 1

    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.clearRect(0, 0, width, height)
    for (const stroke of shell.page.strokes) {
      drawStroke(stroke)
    }
  }

  const finishStroke = () => {
    if (activePointerId === undefined) return
    if (activePoints.length > 0) {
      shell.addStroke(activePoints)
    }
    activePointerId = undefined
    activePoints = []
  }

  const onPointerDown = (event: PointerEvent) => {
    if (activePointerId !== undefined) return
    activePointerId = event.pointerId
    strokeStartedAt = performance.now()
    const point = pointFor(event)
    activePoints = [point]
    canvas.setPointerCapture(event.pointerId)
    drawDot(point)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== activePointerId) return
    const point = pointFor(event)
    const previous = activePoints.at(-1)
    if (!previous) return
    activePoints.push(point)
    drawSegment(previous, point)
  }

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== activePointerId) return
    const point = pointFor(event)
    const previous = activePoints.at(-1)
    if (previous && (previous.x !== point.x || previous.y !== point.y)) {
      activePoints.push(point)
      drawSegment(previous, point)
    }
    finishStroke()
  }

  const onPointerCancel = (event: PointerEvent) => {
    if (event.pointerId !== activePointerId) return
    redraw()
    activePointerId = undefined
    activePoints = []
  }

  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerCancel)

  const resizeObserver = new ResizeObserver(redraw)
  resizeObserver.observe(container)
  redraw()

  return () => {
    resizeObserver.disconnect()
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('pointercancel', onPointerCancel)
  }
}
