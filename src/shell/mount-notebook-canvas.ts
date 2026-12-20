import { getStroke } from 'perfect-freehand'
import {
  adaptedInkColor,
  defaultPageSettings,
  eraserRadiusPx,
  paperFill,
  paperRule,
  paperSpacingPx,
  strokeRenderOptions,
  type PageSettings,
} from './page-settings'
import { drawsInk, pressureOf, tapGesture } from './pointer-policy'
import type { AppShell, Point, Stroke } from './types'

export interface CanvasControls {
  destroy(): void
  redraw(): void
  setTool(tool: 'pen' | 'eraser'): void
  getTool(): 'pen' | 'eraser'
  onToolChanged(handler: (tool: 'pen' | 'eraser') => void): () => void
  setInk(ink: { color?: string; size?: number }): void
  getInk(): { color: string; size: number }
  setFingerDraw(enabled: boolean): void
  getFingerDraw(): boolean
  setPageSettings(settings: PageSettings): void
  getPageSettings(): PageSettings
  setFeedback(marks: readonly CanvasFeedbackMark[]): void
}

/** A non-editable visual mark supplied by the composition root. */
export interface CanvasFeedbackMark {
  x: number
  y: number
  width: number
  height: number
}

type LiveStroke = {
  pointerId: number
  started: number
  points: Point[]
  drawing: boolean
}

type TouchContact = {
  x: number
  y: number
}

const MIN_ZOOM = 0.75
const MAX_ZOOM = 3

/**
 * Full-page ink surface. Stored strokes survive resize. Pencil and mouse write.
 * Touch pans and pinches unless finger drawing is on; a wide palm never inks.
 */
export function mountNotebookCanvas(container: HTMLElement, shell: AppShell): CanvasControls {
  const canvas = document.createElement('canvas')
  canvas.className = 'notebook-ink-canvas'
  canvas.setAttribute('aria-label', 'Handwritten notes')
  canvas.setAttribute('role', 'img')
  // We handle the page's pan and pinch gestures ourselves. This also keeps
  // Safari from selecting a page or cancelling an active Pencil pointer.
  canvas.style.touchAction = 'none'
  container.replaceChildren(canvas)

  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot create a drawing surface.')

  let tool: 'pen' | 'eraser' = 'pen'
  let settings = defaultPageSettings()
  let fingerDraw = settings.fingerDraw
  let color = '#1c1915'
  let size = 8
  let gesture:
    | { fingers: number; started: number; x: number; y: number; moved: number }
    | undefined
  let active: LiveStroke | undefined
  let zoom = 1
  let eraserPreview: Point | undefined
  let feedback: CanvasFeedbackMark[] = []
  let frame: number | undefined
  let destroyed = false
  const toolListeners = new Set<(tool: 'pen' | 'eraser') => void>()
  const touches = new Map<number, TouchContact>()
  let pinchDistance: number | undefined
  let pan: { pointerId: number; x: number; y: number } | undefined

  const pointFor = (event: PointerEvent, started: number): Point => {
    const bounds = canvas.getBoundingClientRect()
    return {
      x: (event.clientX - bounds.left) / zoom,
      y: (event.clientY - bounds.top) / zoom,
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
    const render = strokeRenderOptions(
      settings,
      stroke.points.every((point) => point.pressure === 0.5),
    )
    const outline = getStroke(
      stroke.points.map((point) => [point.x, point.y, point.pressure]),
      {
        size: stroke.size,
        thinning: render.thinning,
        smoothing: render.smoothing,
        streamline: render.streamline,
        simulatePressure: render.simulatePressure,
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
    context.fillStyle = adaptedInkColor(stroke.color, settings.paperTone)
    context.fill(path)
  }

  // The stored page is already on the bitmap while a Pencil writes. Painting
  // just this growing outline avoids replaying every prior stroke on each
  // pointer sample, which is the dominant source of pen latency on long pages.
  const paintLiveInk = () => {
    if (!active?.drawing || tool !== 'pen' || active.points.length === 0) return
    paint({ id: 'live', color, size, points: active.points })
  }

  const paintFaded = (stroke: Stroke) => {
    const path = pathFor(stroke)
    if (!path) return
    context.save()
    context.globalAlpha = 0.55
    context.fillStyle = '#9b9892'
    context.fill(path)
    context.restore()
  }

  const eraserRadius = () => eraserRadiusPx(settings.eraserSize)

  const paintPaper = (cssWidth: number, cssHeight: number) => {
    context.fillStyle = paperFill(settings.paperTone)
    context.fillRect(0, 0, cssWidth, cssHeight)
    if (settings.paperStyle === 'blank') return
    const gap = paperSpacingPx(settings.paperSpacing)
    context.save()
    context.strokeStyle = paperRule(settings.paperTone)
    context.fillStyle = paperRule(settings.paperTone)
    context.lineWidth = 1
    if (settings.paperStyle === 'lined' || settings.paperStyle === 'grid') {
      context.beginPath()
      for (let y = gap; y < cssHeight; y += gap) {
        context.moveTo(0, y)
        context.lineTo(cssWidth, y)
      }
      if (settings.paperStyle === 'grid') {
        for (let x = gap; x < cssWidth; x += gap) {
          context.moveTo(x, 0)
          context.lineTo(x, cssHeight)
        }
      }
      context.stroke()
    } else {
      for (let y = gap; y < cssHeight; y += gap) {
        for (let x = gap; x < cssWidth; x += gap) {
          context.beginPath()
          context.arc(x, y, 1.15, 0, Math.PI * 2)
          context.fill()
        }
      }
    }
    context.restore()
  }

  const paintEraserPreview = () => {
    if (tool !== 'eraser' || !eraserPreview) return
    context.save()
    context.setLineDash([5, 4])
    context.strokeStyle = settings.paperTone === 'dark' ? '#d8d2c6' : '#6d6962'
    context.lineWidth = 1.5
    context.beginPath()
    context.arc(eraserPreview.x, eraserPreview.y, eraserRadius(), 0, Math.PI * 2)
    context.stroke()
    context.restore()
  }

  const paintFeedback = () => {
    if (feedback.length === 0) return
    context.save()
    context.strokeStyle = '#d23b3b'
    context.lineWidth = 2
    context.setLineDash([5, 4])
    for (const mark of feedback) {
      const width = Math.max(mark.width, 18)
      const height = Math.max(mark.height, 14)
      context.beginPath()
      context.ellipse(mark.x + width / 2, mark.y + height / 2, width / 2 + 5, height / 2 + 4, 0, 0, Math.PI * 2)
      context.stroke()
    }
    context.restore()
  }

  /**
   * Repaints the bitmap at most once per display frame. Reallocating a retina
   * canvas for every Pencil sample is expensive enough to make the next
   * letter feel blocked, especially after a page has several strokes.
   */
  const redrawNow = () => {
    const view = container.getBoundingClientRect()
    const cssWidth = Math.max(1, Math.round(view.width || 1))
    const cssHeight = contentHeight(Math.max(1, Math.round((view.height || 1) / zoom)))
    const scale = window.devicePixelRatio || 1
    const displayWidth = `${cssWidth * zoom}px`
    const displayHeight = `${cssHeight * zoom}px`
    if (canvas.style.width !== displayWidth) canvas.style.width = displayWidth
    if (canvas.style.height !== displayHeight) canvas.style.height = displayHeight
    canvas.style.marginInline = zoom < 1 ? 'auto' : '0'
    const bitmapWidth = Math.round(cssWidth * scale)
    const bitmapHeight = Math.round(cssHeight * scale)
    // Assigning width or height clears and reallocates the whole canvas.
    // Do that only when its dimensions actually changed.
    if (canvas.width !== bitmapWidth) canvas.width = bitmapWidth
    if (canvas.height !== bitmapHeight) canvas.height = bitmapHeight
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.clearRect(0, 0, cssWidth, cssHeight)
    paintPaper(cssWidth, cssHeight)
    if (canvas.dataset) {
      canvas.dataset.paperStyle = settings.paperStyle
      canvas.dataset.paperTone = settings.paperTone
      canvas.dataset.paperSpacing = settings.paperSpacing
      canvas.dataset.eraserSize = settings.eraserSize
    }
    const activeEraser = active?.drawing && tool === 'eraser' ? active : undefined
    const erased =
      activeEraser
        ? new Set(
            shell.page.strokes
              .filter((stroke) => hits(stroke, activeEraser.points, eraserRadius()))
              .map((stroke) => stroke.id),
          )
        : undefined
    for (const stroke of shell.page.strokes) {
      if (erased?.has(stroke.id)) paintFaded(stroke)
      else paint(stroke)
    }
    if (active?.drawing && tool === 'pen' && active.points.length > 0) {
      paint({ id: 'live', color, size, points: active.points })
    }
    paintFeedback()
    paintEraserPreview()
  }

  const redraw = () => {
    if (destroyed || frame !== undefined) return
    if (typeof window.requestAnimationFrame !== 'function') {
      redrawNow()
      return
    }
    frame = window.requestAnimationFrame(() => {
      frame = undefined
      if (!destroyed) redrawNow()
    })
  }

  const distanceToSegment = (
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number,
  ) => {
    const dx = bx - ax
    const dy = by - ay
    const length2 = dx * dx + dy * dy
    if (length2 === 0) return Math.hypot(px - ax, py - ay)
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length2))
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
  }

  const hits = (stroke: Stroke, points: readonly Point[], radius: number) => {
    const reach = radius + stroke.size / 2
    const first = stroke.points[0]
    if (!first) return false
    if (stroke.points.length === 1) {
      return points.some((point) => Math.hypot(point.x - first.x, point.y - first.y) <= reach)
    }
    for (let index = 1; index < stroke.points.length; index += 1) {
      const start = stroke.points[index - 1]
      const end = stroke.points[index]
      if (!start || !end) continue
      for (const point of points) {
        if (distanceToSegment(point.x, point.y, start.x, start.y, end.x, end.y) <= reach) return true
      }
    }
    return false
  }

  const commit = (points: Point[]) => {
    if (points.length === 0) return
    if (tool === 'eraser') {
      const radius = eraserRadius()
      const ids = shell.page.strokes.filter((stroke) => hits(stroke, points, radius)).map((stroke) => stroke.id)
      shell.removeStrokes(ids)
      return
    }
    shell.addStroke(points, { color, size })
  }

  const setTool = (next: 'pen' | 'eraser') => {
    if (tool === next) return
    tool = next
    if (tool !== 'eraser') eraserPreview = undefined
    for (const listener of toolListeners) listener(tool)
    redraw()
  }

  // Safari reports an ordinary finger contact wider than the old 40px cutoff
  // on some iPads. Keep gesture contacts generous; a true palm is much wider.
  const isPalm = (event: PointerEvent) => event.width > 80

  // Some styluses expose an eraser end through the standard Pointer Events
  // eraser-button bit. Apple Pencil's side double-tap itself is not exposed
  // to Safari, but this makes browsers that do expose an eraser button work.
  const usesPointerEraser = (event: PointerEvent) =>
    event.pointerType === 'pen' && (event.button === 5 || (event.buttons & 32) !== 0)

  const touchPair = (): [TouchContact, TouchContact] | undefined => {
    const pair = [...touches.values()].slice(0, 2)
    const first = pair[0]
    const second = pair[1]
    return first && second ? [first, second] : undefined
  }

  const distance = ([first, second]: [TouchContact, TouchContact]) =>
    Math.hypot(second.x - first.x, second.y - first.y)

  const center = ([first, second]: [TouchContact, TouchContact]) => ({
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
  })

  const clampZoom = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value))

  const zoomAround = (nextZoom: number, clientX: number, clientY: number) => {
    const next = clampZoom(nextZoom)
    if (Math.abs(next - zoom) < 0.001) return
    const before = canvas.getBoundingClientRect()
    const pointX = (clientX - before.left) / zoom
    const pointY = (clientY - before.top) / zoom
    zoom = next
    redrawNow()

    const viewport = container.getBoundingClientRect()
    const after = canvas.getBoundingClientRect()
    const contentLeft = after.left - viewport.left + container.scrollLeft
    const contentTop = after.top - viewport.top + container.scrollTop
    container.scrollLeft = contentLeft + pointX * zoom - (clientX - viewport.left)
    container.scrollTop = contentTop + pointY * zoom - (clientY - viewport.top)
  }

  const startTouch = (event: PointerEvent) => {
    if (active || isPalm(event)) {
      event.preventDefault()
      return
    }
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const pair = touchPair()
    if (pair) {
      pinchDistance = distance(pair)
      pan = undefined
      if (gesture) gesture.fingers = Math.max(gesture.fingers, touches.size)
    } else {
      pan = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
      gesture = {
        fingers: 1,
        started: performance.now(),
        x: event.clientX,
        y: event.clientY,
        moved: 0,
      }
    }
    if (touches.size >= 2 && gesture) gesture.fingers = touches.size
    event.preventDefault()
  }

  const moveTouch = (event: PointerEvent) => {
    if (active) {
      event.preventDefault()
      return
    }
    const contact = touches.get(event.pointerId)
    if (!contact) {
      event.preventDefault()
      return
    }
    const previous = { ...contact }
    contact.x = event.clientX
    contact.y = event.clientY
    if (gesture) {
      gesture.moved = Math.max(gesture.moved, Math.hypot(contact.x - gesture.x, contact.y - gesture.y))
      gesture.fingers = Math.max(gesture.fingers, touches.size)
    }
    const pair = touchPair()
    if (pair) {
      const nextDistance = distance(pair)
      if (pinchDistance && nextDistance > 0) {
        const focus = center(pair)
        zoomAround(zoom * (nextDistance / pinchDistance), focus.x, focus.y)
      }
      pinchDistance = nextDistance
      pan = undefined
    } else if (pan?.pointerId === event.pointerId) {
      container.scrollLeft -= contact.x - previous.x
      container.scrollTop -= contact.y - previous.y
      pan = { pointerId: event.pointerId, x: contact.x, y: contact.y }
    }
    event.preventDefault()
  }

  const finishTouch = (event: PointerEvent) => {
    if (!touches.delete(event.pointerId)) {
      event.preventDefault()
      return
    }
    if (touches.size === 0 && gesture) {
      const action = settings.multiFingerGestures
        ? tapGesture(gesture.fingers, gesture.moved, performance.now() - gesture.started)
        : 'none'
      if (action === 'undo') shell.undo()
      if (action === 'redo') shell.redo()
      gesture = undefined
    }
    const remaining = [...touches.entries()]
    const next = remaining[0]
    if (next && touches.size === 1) {
      pan = { pointerId: next[0], x: next[1].x, y: next[1].y }
    } else {
      pan = undefined
    }
    pinchDistance = undefined
    event.preventDefault()
  }

  const beginInk = (event: PointerEvent) => {
    // iPad Safari occasionally loses an end event when a hand touches the
    // display during a lift. Commit that old stroke before accepting the new
    // contact; never make the writer wait for a timeout.
    if (active) finishActiveStroke(active.pointerId)
    // While ink is live, hand contacts are never allowed to pan or zoom
    // the page underneath the stroke.
    touches.clear()
    pinchDistance = undefined
    pan = undefined
    gesture = undefined
    if (usesPointerEraser(event)) setTool('eraser')
    const shouldDraw = drawsInk({
      pointerType: event.pointerType,
      fingerDraw,
      width: event.width || 0,
    })
    if (!shouldDraw) return
    const started = performance.now()
    active = { pointerId: event.pointerId, started, points: [pointFor(event, started)], drawing: true }
    if (tool === 'eraser') eraserPreview = active.points[0]
    canvas.setPointerCapture(event.pointerId)
    event.preventDefault()
    if (tool === 'eraser') redraw()
    else paintLiveInk()
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      if (fingerDraw && !isPalm(event) && touches.size === 0 && !active) {
        beginInk(event)
        return
      }
      if (fingerDraw && active && touches.size === 0) {
        // A second finger cancels the in-progress finger stroke and pinches.
        active = undefined
        redraw()
      }
      startTouch(event)
      return
    }
    if (event.pointerType !== 'pen' && event.pointerType !== 'mouse') return
    beginInk(event)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' && !(active && event.pointerId === active.pointerId)) {
      moveTouch(event)
      return
    }
    if (!active || event.pointerId !== active.pointerId || !active.drawing) {
      if ((event.pointerType === 'pen' || event.pointerType === 'mouse') && tool === 'eraser') {
        eraserPreview = pointFor(event, performance.now())
        redraw()
      }
      return
    }
    const coalesced = event.getCoalescedEvents?.() ?? []
    const samples = coalesced.length > 0 ? coalesced : [event]
    for (const sample of samples) active.points.push(pointFor(sample, active.started))
    if (tool === 'eraser') {
      eraserPreview = active.points.at(-1)
      redraw()
      return
    }
    paintLiveInk()
  }

  const finishActiveStroke = (pointerId: number) => {
    if (active?.pointerId !== pointerId) return
    const finished = active
    // Unlock the next Pencil contact before notifying storage, recognition,
    // or redraw listeners. Those listeners must never hold the input lock.
    active = undefined
    if (finished.drawing) commit(finished.points)
    redraw()
  }

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerType === 'touch' && !(active && event.pointerId === active.pointerId)) {
      finishTouch(event)
      return
    }
    finishActiveStroke(event.pointerId)
  }

  const onPointerCancel = (event: PointerEvent) => {
    if (event.pointerType === 'touch' && !(active && event.pointerId === active.pointerId)) {
      finishTouch(event)
      return
    }
    // Preserve a stroke even if Safari cancels its final pointer event. This
    // is common when a palm brushes the display as a Pencil lifts.
    finishActiveStroke(event.pointerId)
  }

  const onPointerLeave = (event: PointerEvent) => {
    if ((event.pointerType !== 'pen' && event.pointerType !== 'mouse') || active) return
    if (eraserPreview) {
      eraserPreview = undefined
      redraw()
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown, { passive: false })
  canvas.addEventListener('pointermove', onPointerMove, { passive: false })
  canvas.addEventListener('pointerup', onPointerUp, { passive: false })
  canvas.addEventListener('pointercancel', onPointerCancel, { passive: false })
  canvas.addEventListener('lostpointercapture', onPointerCancel)
  canvas.addEventListener('pointerleave', onPointerLeave)
  // Capture normally delivers these terminal events to the canvas. Keep a
  // window-level fallback for the Safari cases where it does not.
  const onWindowPointerEnd = (event: PointerEvent) => {
    if (event.pointerType === 'pen' || event.pointerType === 'mouse' || event.pointerType === 'touch') {
      finishActiveStroke(event.pointerId)
    }
  }
  const hasWindowEvents = typeof window.addEventListener === 'function'
  if (hasWindowEvents) {
    window.addEventListener('pointerup', onWindowPointerEnd, true)
    window.addEventListener('pointercancel', onWindowPointerEnd, true)
  }
  const stopPage = shell.onPageChanged(redraw)
  const resizeObserver = new ResizeObserver(redraw)
  resizeObserver.observe(container)
  redrawNow()

  return {
    destroy() {
      destroyed = true
      stopPage()
      resizeObserver.disconnect()
      if (frame !== undefined && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(frame)
      }
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerCancel)
      canvas.removeEventListener('lostpointercapture', onPointerCancel)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      if (hasWindowEvents) {
        window.removeEventListener('pointerup', onWindowPointerEnd, true)
        window.removeEventListener('pointercancel', onWindowPointerEnd, true)
      }
    },
    redraw,
    setTool,
    getTool() {
      return tool
    },
    onToolChanged(handler) {
      toolListeners.add(handler)
      return () => {
        toolListeners.delete(handler)
      }
    },
    setInk(ink) {
      let changed = false
      if (ink.color && ink.color !== color) {
        color = ink.color
        changed = true
      }
      if (typeof ink.size === 'number' && ink.size > 0 && ink.size !== size) {
        size = ink.size
        changed = true
      }
      if (changed) redraw()
    },
    getInk() {
      return { color, size }
    },
    setFingerDraw(enabled) {
      fingerDraw = enabled
      settings = { ...settings, fingerDraw: enabled }
    },
    getFingerDraw() {
      return fingerDraw
    },
    setPageSettings(next) {
      settings = { ...next }
      fingerDraw = settings.fingerDraw
      color = adaptedInkColor(color, settings.paperTone)
      redraw()
    },
    getPageSettings() {
      return { ...settings }
    },
    setFeedback(marks) {
      feedback = marks.map((mark) => ({ ...mark }))
      redraw()
    },
  }
}
