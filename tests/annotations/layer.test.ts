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
})
