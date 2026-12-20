import { describe, expect, it } from 'vitest'
import {
  CIRCLE_COLOR,
  TEXT_COLOR,
  createAnnotationLayer,
  paintMarks,
  redrawOverlay,
} from '../../src/annotations'
import type { OverlayContext } from '../../src/annotations'

interface DrawCall {
  name: string
  args: unknown[]
}

function recordingContext(width = 200, height = 120): OverlayContext & { calls: DrawCall[] } {
  const calls: DrawCall[] = []
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push({ name, args })
    }

  return {
    calls,
    canvas: { width, height },
    save: record('save'),
    restore: record('restore'),
    clearRect: record('clearRect'),
    beginPath: record('beginPath'),
    arc: record('arc'),
    stroke: record('stroke'),
    fillText: record('fillText'),
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    font: '',
  }
}

describe('paintMarks', () => {
  it('draws a circle mark onto the overlay context', () => {
    const context = recordingContext()
    const painted = paintMarks(context, [
      { id: 'mark-1', kind: 'circle', x: 40, y: 50, radius: 12 },
    ])

    expect(painted).toEqual(['mark-1'])
    expect(context.calls.map((call) => call.name)).toEqual([
      'save',
      'beginPath',
      'arc',
      'stroke',
      'restore',
    ])
    expect(context.calls[2]?.args).toEqual([40, 50, 12, 0, Math.PI * 2])
    expect(context.strokeStyle).toBe(CIRCLE_COLOR)
    expect(context.lineWidth).toBe(2)
  })

  it('draws a circle label and a text mark', () => {
    const context = recordingContext()
    paintMarks(context, [
      { id: 'mark-1', kind: 'circle', x: 10, y: 20, radius: 8, label: 'sign' },
      { id: 'mark-2', kind: 'text', x: 60, y: 24, text: 'next step' },
    ])

    const texts = context.calls.filter((call) => call.name === 'fillText')
    expect(texts.map((call) => call.args)).toEqual([
      ['sign', 10 + 8 + 4, 20],
      ['next step', 60, 24],
    ])
    expect(context.fillStyle).toBe(TEXT_COLOR)
    expect(context.font).toBe('18px sans-serif')
  })

  it('skips a circle with a non-positive radius and an empty text mark', () => {
    const context = recordingContext()
    const painted = paintMarks(context, [
      { id: 'mark-1', kind: 'circle', x: 10, y: 10, radius: 0 },
      { id: 'mark-2', kind: 'text', x: 12, y: 14, text: '' },
      { id: 'mark-3', kind: 'circle', x: 30, y: 30, radius: 5 },
    ])

    expect(painted).toEqual(['mark-3'])
    expect(context.calls.filter((call) => call.name === 'arc')).toHaveLength(1)
    expect(context.calls.filter((call) => call.name === 'fillText')).toHaveLength(0)
  })
})

describe('redrawOverlay', () => {
  it('clears the overlay, then paints the current marks', () => {
    const context = recordingContext(320, 180)
    const painted = redrawOverlay(context, [
      { id: 'mark-1', kind: 'circle', x: 16, y: 18, radius: 7 },
      { id: 'mark-2', kind: 'text', x: 40, y: 22, text: 'units' },
    ])

    expect(painted).toEqual(['mark-1', 'mark-2'])
    expect(context.calls[0]).toEqual({ name: 'clearRect', args: [0, 0, 320, 180] })
    expect(context.calls.some((call) => call.name === 'arc')).toBe(true)
    expect(context.calls.some((call) => call.name === 'fillText')).toBe(true)
  })

  it('clears leftover marks after the layer is emptied', () => {
    const layer = createAnnotationLayer()
    const context = recordingContext(100, 80)
    layer.add({ kind: 'circle', x: 8, y: 9, radius: 4 })
    layer.redraw(context)
    expect(layer.painted()).toEqual(['mark-1'])

    layer.clear()
    context.calls.length = 0
    layer.redraw(context)

    expect(context.calls).toEqual([{ name: 'clearRect', args: [0, 0, 100, 80] }])
    expect(layer.painted()).toEqual([])
    expect(layer.list()).toEqual([])
  })
})
