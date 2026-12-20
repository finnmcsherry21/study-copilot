import { describe, expect, it } from 'vitest'
import { createAnnotationLayer } from '../../src/annotations'

describe('annotation layer', () => {
  it('stores a circle mark and clears it', () => {
    const layer = createAnnotationLayer()
    const mark = layer.add({
      kind: 'circle',
      x: 12,
      y: 40,
      radius: 8,
      label: 'sign',
    })

    expect(mark.id).toMatch(/^mark-/)
    expect(layer.list()).toEqual([
      { id: mark.id, kind: 'circle', x: 12, y: 40, radius: 8, label: 'sign' },
    ])

    layer.clear()
    expect(layer.list()).toEqual([])
  })

  it('stores a text mark after a circle and keeps add order', () => {
    const layer = createAnnotationLayer()
    const circle = layer.add({ kind: 'circle', x: 10, y: 20, radius: 6 })
    const text = layer.add({ kind: 'text', x: 30, y: 40, text: 'check the sign' })

    expect(circle.id).toBe('mark-1')
    expect(text.id).toBe('mark-2')
    expect(layer.list()).toEqual([
      { id: 'mark-1', kind: 'circle', x: 10, y: 20, radius: 6 },
      { id: 'mark-2', kind: 'text', x: 30, y: 40, text: 'check the sign' },
    ])
  })

  it('returns copies so a caller cannot rewrite a stored mark', () => {
    const layer = createAnnotationLayer()
    const added = layer.add({ kind: 'text', x: 4, y: 8, text: 'hint' })
    if (added.kind === 'text') added.text = 'changed'
    const listed = layer.list()[0]
    expect(listed).toEqual({ id: 'mark-1', kind: 'text', x: 4, y: 8, text: 'hint' })
    if (listed && listed.kind === 'text') listed.text = 'also changed'
    expect(layer.list()).toEqual([{ id: 'mark-1', kind: 'text', x: 4, y: 8, text: 'hint' }])
  })

  it('asks for a redraw after add or clear, then records the painted ids', () => {
    const layer = createAnnotationLayer()
    expect(layer.needsRedraw()).toBe(false)
    expect(layer.painted()).toEqual([])

    layer.add({ kind: 'circle', x: 1, y: 2, radius: 3 })
    expect(layer.needsRedraw()).toBe(true)

    const context = {
      canvas: { width: 100, height: 80 },
      save() {},
      restore() {},
      clearRect() {},
      beginPath() {},
      arc() {},
      stroke() {},
      fillText() {},
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
      font: '',
    }
    layer.redraw(context)
    expect(layer.needsRedraw()).toBe(false)
    expect(layer.painted()).toEqual(['mark-1'])

    layer.clear()
    expect(layer.needsRedraw()).toBe(true)
    layer.redraw(context)
    expect(layer.needsRedraw()).toBe(false)
    expect(layer.painted()).toEqual([])
    expect(layer.list()).toEqual([])
  })
})
