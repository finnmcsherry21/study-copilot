import { describe, expect, it } from 'vitest'
import { drawsInk, pressureOf, tapGesture } from '../../src/shell'

describe('pointer policy', () => {
  it('defaults missing or zero pressure to a medium reading', () => {
    expect(pressureOf(undefined)).toBe(0.5)
    expect(pressureOf(0)).toBe(0.5)
    expect(pressureOf(0.35)).toBe(0.35)
  })

  it('lets a Pencil or mouse draw, and lets a narrow finger draw only when asked', () => {
    expect(drawsInk({ pointerType: 'pen', fingerDraw: false, width: 1 })).toBe(true)
    expect(drawsInk({ pointerType: 'mouse', fingerDraw: false, width: 1 })).toBe(true)
    expect(drawsInk({ pointerType: 'touch', fingerDraw: false, width: 8 })).toBe(false)
    expect(drawsInk({ pointerType: 'touch', fingerDraw: true, width: 8 })).toBe(true)
    expect(drawsInk({ pointerType: 'touch', fingerDraw: true, width: 96 })).toBe(false)
    expect(drawsInk({ pointerType: 'unknown', fingerDraw: false, width: 0 })).toBe(false)
  })

  it('treats a short two-finger tap as undo and three fingers as redo', () => {
    expect(tapGesture(2, 4, 120)).toBe('undo')
    expect(tapGesture(3, 4, 120)).toBe('redo')
    expect(tapGesture(2, 40, 120)).toBe('none')
  })
})
