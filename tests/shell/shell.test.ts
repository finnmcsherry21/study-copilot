import { describe, expect, it } from 'vitest'
import { createShell } from '../../src/shell'

describe('app shell', () => {
  it('stores a finished stroke and notifies listeners', () => {
    const shell = createShell('page-1')
    const seen: string[] = []
    shell.onStrokeFinished((stroke) => {
      seen.push(stroke.id)
    })

    const stroke = shell.addStroke([
      { x: 0, y: 0, t: 0 },
      { x: 3, y: 4, t: 16 },
    ])

    expect(shell.page.id).toBe('page-1')
    expect(shell.page.strokes).toHaveLength(1)
    expect(shell.page.strokes[0]?.id).toBe(stroke.id)
    expect(stroke.points).toEqual([
      { x: 0, y: 0, t: 0, pressure: 0.5 },
      { x: 3, y: 4, t: 16, pressure: 0.5 },
    ])
    expect(stroke.color).toBe('#1c1915')
    expect(stroke.size).toBe(8)
    expect(seen).toEqual([stroke.id])
  })

  it('keeps the stored stroke when the caller mutates the returned points', () => {
    const shell = createShell()
    const stroke = shell.addStroke([{ x: 1, y: 2, t: 0 }])
    const returned = stroke.points[0]
    expect(returned).toBeDefined()
    if (!returned) return
    returned.x = 99
    expect(shell.page.strokes[0]?.points[0]?.x).toBe(1)
  })

  it('undoes and redoes a stroke', () => {
    const shell = createShell()
    shell.addStroke([{ x: 1, y: 1, t: 0, pressure: 0.8 }])
    expect(shell.page.strokes[0]?.points[0]?.pressure).toBe(0.8)
    expect(shell.undo()).toBe(true)
    expect(shell.page.strokes).toHaveLength(0)
    expect(shell.redo()).toBe(true)
    expect(shell.page.strokes).toHaveLength(1)
  })

  it('does not record history while ink is restored', () => {
    const shell = createShell()
    shell.addStroke([{ x: 2, y: 2, t: 0 }], { color: '#2457d6', size: 14 }, { history: false })
    expect(shell.undo()).toBe(false)
    expect(shell.page.strokes[0]?.color).toBe('#2457d6')
    expect(shell.page.strokes[0]?.size).toBe(14)
  })

  it('undoes a stroke replacement back to the original ink', () => {
    const shell = createShell()
    const raw = shell.addStroke(
      [
        { x: 1, y: 1, t: 0 },
        { x: 8, y: 9, t: 12 },
      ],
      { color: '#d23b3b', size: 11 },
    )
    const neat = shell.replaceStrokes(
      [raw.id],
      [
        {
          color: '#d23b3b',
          size: 11,
          points: [
            { x: 2, y: 2, t: 0 },
            { x: 2, y: 10, t: 12 },
          ],
        },
      ],
    )
    expect(neat).toHaveLength(1)
    expect(shell.page.strokes[0]?.id).toBe(neat[0]?.id)
    expect(shell.undo()).toBe(true)
    expect(shell.page.strokes).toHaveLength(1)
    expect(shell.page.strokes[0]?.id).toBe(raw.id)
    expect(shell.page.strokes[0]?.points[1]?.x).toBe(8)
    expect(shell.undo()).toBe(true)
    expect(shell.page.strokes).toHaveLength(0)
  })
})
