import { describe, expect, it } from 'vitest'
import { barChartBars, linePlotPoints } from '../../src/plots'

describe('linePlotPoints', () => {
  it('returns two points for a two-value line', () => {
    expect(linePlotPoints([2, 5])).toEqual([
      { x: 0, y: 2 },
      { x: 1, y: 5 },
    ])
  })

  it('returns no points for an empty list', () => {
    expect(linePlotPoints([])).toEqual([])
  })

  it('returns one point for a single value', () => {
    expect(linePlotPoints([4])).toEqual([{ x: 0, y: 4 }])
  })
})

describe('barChartBars', () => {
  it('returns two bars for a two-value chart', () => {
    const bars = barChartBars([3, 6], { width: 280, height: 160 })
    expect(bars).toHaveLength(2)
    expect(bars[0]).toMatchObject({ index: 0, value: 3 })
    expect(bars[1]).toMatchObject({ index: 1, value: 6 })
    expect(bars[1]?.height).toBeGreaterThan(bars[0]?.height ?? 0)
  })

  it('returns no bars for an empty list', () => {
    expect(barChartBars([])).toEqual([])
  })

  it('returns one bar for a single value', () => {
    const bars = barChartBars([7], { width: 280, height: 160 })
    expect(bars).toHaveLength(1)
    expect(bars[0]).toMatchObject({ index: 0, value: 7 })
    expect(bars[0]?.height).toBeGreaterThan(0)
  })
})
