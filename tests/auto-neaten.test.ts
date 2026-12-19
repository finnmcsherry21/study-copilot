import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AUTO_NEATEN_DELAY_MS,
  checkHandwrittenMath,
  installAutoNeaten,
  neatenPageGlyphs,
} from '../src/main'
import { neatGlyphInk, templateStrokes, type NeatenGlyph } from '../src/recognition'
import { createShell, loadInk, saveInk, type InkStore, type Stroke } from '../src/shell'
import type { RecognitionEngine } from '../src/recognition'

function messyGlyph(
  glyph: NeatenGlyph,
  box: { x: number; y: number; width: number; height: number },
  ink: { color: string; size: number },
  jitter = 2.4,
) {
  return templateStrokes(glyph).map((stroke, strokeIndex) => ({
    color: ink.color,
    size: ink.size,
    points: stroke.map((point, pointIndex) => ({
      x: box.x + point.x * box.width + Math.sin(pointIndex + strokeIndex) * jitter,
      y: box.y + point.y * box.height + Math.cos(pointIndex + strokeIndex) * jitter,
      t: pointIndex * 8,
      pressure: 0.6,
    })),
  }))
}

function addGlyph(
  shell: ReturnType<typeof createShell>,
  glyph: NeatenGlyph,
  box: { x: number; y: number; width: number; height: number },
  ink = { color: '#2457d6', size: 12 },
) {
  return messyGlyph(glyph, box, ink).map((stroke) => shell.addStroke(stroke.points, ink))
}

function boundsOf(strokes: readonly Stroke[]) {
  const xs = strokes.flatMap((stroke) => stroke.points.map((point) => point.x))
  const ys = strokes.flatMap((stroke) => stroke.points.map((point) => point.y))
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  }
}

function memoryStore(): InkStore {
  const raw = new Map<string, string>()
  return {
    get: (key) => raw.get(key) ?? null,
    set: (key, value) => {
      raw.set(key, value)
    },
  }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('auto-neatening', () => {
  it('rewrites a high-confidence digit and letter to neat strokes matching box, color, and thickness', () => {
    const shell = createShell()
    const ink = { color: '#d23b3b', size: 14 }
    addGlyph(shell, '8', { x: 40, y: 30, width: 36, height: 50 }, ink)
    addGlyph(shell, '5', { x: 110, y: 32, width: 34, height: 46 }, ink)
    const raw = shell.page.strokes.map((stroke) => stroke.points.map((point) => ({ ...point })))
    const rawBounds = boundsOf(shell.page.strokes)

    const replacements = neatenPageGlyphs(shell)
    expect(replacements.length).toBe(2)
    const neat = shell.page.strokes
    expect(neat.length).toBeGreaterThan(0)
    expect(neat.every((stroke) => stroke.color === '#d23b3b' && stroke.size === 14)).toBe(true)
    expect(neat.flatMap((stroke) => stroke.points)).not.toEqual(raw.flat())
    const neatBounds = boundsOf(neat)
    expect(neatBounds.x).toBeGreaterThanOrEqual(rawBounds.x - 2)
    expect(neatBounds.y).toBeGreaterThanOrEqual(rawBounds.y - 2)
    expect(neatBounds.x + neatBounds.width).toBeLessThanOrEqual(rawBounds.x + rawBounds.width + 2)
    expect(neatBounds.y + neatBounds.height).toBeLessThanOrEqual(rawBounds.y + rawBounds.height + 2)
  })

  it('leaves low-confidence scribbles untouched', () => {
    const shell = createShell()
    shell.addStroke(
      [
        { x: 10, y: 10, t: 0 },
        { x: 18, y: 40, t: 8 },
        { x: 12, y: 22, t: 16 },
        { x: 44, y: 18, t: 24 },
        { x: 16, y: 36, t: 32 },
        { x: 40, y: 42, t: 40 },
        { x: 14, y: 14, t: 48 },
      ],
      { color: '#1c1915', size: 8 },
    )
    const before = shell.page.strokes
    expect(neatenPageGlyphs(shell)).toEqual([])
    expect(shell.page.strokes).toEqual(before)
  })

  it('undo restores the original raw strokes, then removes them', () => {
    const shell = createShell()
    const raw = addGlyph(shell, '5', { x: 20, y: 20, width: 32, height: 44 })
    const rawIds = raw.map((stroke) => stroke.id)
    neatenPageGlyphs(shell)
    expect(shell.page.strokes.map((stroke) => stroke.id)).not.toEqual(rawIds)
    expect(shell.undo()).toBe(true)
    expect(shell.page.strokes.map((stroke) => stroke.id)).toEqual(rawIds)
    for (let index = 0; index < rawIds.length; index += 1) expect(shell.undo()).toBe(true)
    expect(shell.page.strokes).toHaveLength(0)
  })

  it('erases a neatened glyph cleanly', () => {
    const shell = createShell()
    addGlyph(shell, '2', { x: 24, y: 24, width: 30, height: 42 })
    neatenPageGlyphs(shell)
    const ids = shell.page.strokes.map((stroke) => stroke.id)
    expect(ids.length).toBeGreaterThan(0)
    shell.removeStrokes(ids)
    expect(shell.page.strokes).toHaveLength(0)
  })

  it('does not rewrite when Auto-neaten is off', () => {
    vi.useFakeTimers()
    const shell = createShell()
    addGlyph(shell, '7', { x: 16, y: 16, width: 28, height: 40 })
    const before = shell.page.strokes
    const control = installAutoNeaten(shell, { getAutoNeaten: () => false })
    shell.addStroke(
      [
        { x: 80, y: 20, t: 0 },
        { x: 90, y: 50, t: 12 },
      ],
      { color: '#1c1915', size: 8 },
    )
    vi.advanceTimersByTime(AUTO_NEATEN_DELAY_MS + 20)
    expect(shell.page.strokes.slice(0, before.length)).toEqual(before)
    control.stop()
  })

  it('waits for the configured pause delay before rewriting', () => {
    vi.useFakeTimers()
    const shell = createShell()
    const control = installAutoNeaten(shell, {
      getAutoNeaten: () => true,
      getAutoNeatenDelayMs: () => 350,
    })
    addGlyph(shell, '7', { x: 20, y: 20, width: 30, height: 42 })
    const rawIds = shell.page.strokes.map((stroke) => stroke.id)
    vi.advanceTimersByTime(330)
    expect(shell.page.strokes.map((stroke) => stroke.id)).toEqual(rawIds)
    vi.advanceTimersByTime(40)
    expect(shell.page.strokes.map((stroke) => stroke.id)).not.toEqual(rawIds)
    control.stop()
  })

  it('does not rewrite on the live stroke itself and waits for the pause', () => {
    vi.useFakeTimers()
    const shell = createShell()
    const control = installAutoNeaten(shell, { getAutoNeaten: () => true })
    addGlyph(shell, '7', { x: 20, y: 20, width: 30, height: 42 })
    const rawIds = shell.page.strokes.map((stroke) => stroke.id)
    expect(shell.page.strokes.map((stroke) => stroke.id)).toEqual(rawIds)
    vi.advanceTimersByTime(AUTO_NEATEN_DELAY_MS - 20)
    expect(shell.page.strokes.map((stroke) => stroke.id)).toEqual(rawIds)
    vi.advanceTimersByTime(40)
    expect(shell.page.strokes.map((stroke) => stroke.id)).not.toEqual(rawIds)
    control.stop()
  })

  it('keeps undone raw ink from being rewritten again', () => {
    vi.useFakeTimers()
    const shell = createShell()
    const control = installAutoNeaten(shell, { getAutoNeaten: () => true })
    const raw = addGlyph(shell, '3', { x: 18, y: 18, width: 30, height: 42 })
    vi.advanceTimersByTime(AUTO_NEATEN_DELAY_MS + 10)
    expect(shell.undo()).toBe(true)
    const restored = shell.page.strokes.map((stroke) => stroke.id)
    expect(restored).toEqual(raw.map((stroke) => stroke.id))
    vi.advanceTimersByTime(AUTO_NEATEN_DELAY_MS + 10)
    expect(shell.page.strokes.map((stroke) => stroke.id)).toEqual(restored)
    control.stop()
  })

  it('persists neat strokes across a store reload', () => {
    const shell = createShell()
    addGlyph(shell, '9', { x: 12, y: 12, width: 30, height: 42 }, { color: '#1f7a4d', size: 10 })
    neatenPageGlyphs(shell)
    const store = memoryStore()
    saveInk(store, shell.page.strokes)
    const restored = loadInk(store)
    expect(restored).toHaveLength(shell.page.strokes.length)
    expect(restored[0]?.color).toBe('#1f7a4d')
    expect(restored[0]?.size).toBe(10)
    expect(restored[0]?.points.length).toBe(shell.page.strokes[0]?.points.length)
  })

  it('still flags a broken equation written with neatened glyphs', async () => {
    const shell = createShell()
    const line = (top: number) => {
      const glyphs: NeatenGlyph[] = ['2', '+', '2', '=', '5']
      glyphs.forEach((glyph, index) => {
        const neat = neatGlyphInk(
          glyph,
          { x: 20 + index * 34, y: top, width: 26, height: 36 },
          { color: '#1c1915', size: 8 },
        )
        neat.forEach((stroke) => {
          shell.addStroke(stroke.points, { color: stroke.color, size: stroke.size })
        })
      })
    }
    line(30)
    line(100)
    const engine: RecognitionEngine = {
      async recognize(strokes) {
        const top = Math.min(...strokes.flatMap((item) => item.points.map((point) => point.y)))
        return { latex: top < 80 ? '2 + 2 = 4' : '2 + 2 = 5', elapsedMs: 3 }
      },
    }
    const result = await checkHandwrittenMath(shell.page.strokes, engine)
    expect(result.status.state).toBe('broken')
    expect(result.marks).toHaveLength(1)
  })
})
