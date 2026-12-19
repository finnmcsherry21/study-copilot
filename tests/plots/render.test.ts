import { describe, expect, it } from 'vitest'
import { renderBarChart, renderLinePlot } from '../../src/plots'

function svgHost(): { innerHTML: string } {
  return { innerHTML: '' }
}

describe('renderLinePlot', () => {
  it('draws a two-point line into the caller container', () => {
    const container = svgHost()
    const points = renderLinePlot(container, [2, 5], { width: 280, height: 160 })
    expect(points).toEqual([
      { x: 0, y: 2 },
      { x: 1, y: 5 },
    ])
    expect(container.innerHTML).toContain('<svg')
    expect(container.innerHTML).toContain('<polyline')
    expect(container.innerHTML.match(/<circle /g)?.length).toBe(2)
  })

  it('draws an empty line plot and a single point', () => {
    const empty = svgHost()
    expect(renderLinePlot(empty, [])).toEqual([])
    expect(empty.innerHTML).toContain('<svg')
    expect(empty.innerHTML).not.toContain('<polyline')

    const single = svgHost()
    expect(renderLinePlot(single, [9])).toEqual([{ x: 0, y: 9 }])
    expect(single.innerHTML).toContain('<circle ')
    expect(single.innerHTML).not.toContain('<polyline')
  })
})

describe('renderBarChart', () => {
  it('draws two bars into the caller container', () => {
    const container = svgHost()
    const bars = renderBarChart(container, [3, 6], { width: 280, height: 160 })
    expect(bars).toHaveLength(2)
    expect(container.innerHTML).toContain('<svg')
    expect(container.innerHTML.match(/<rect /g)?.length).toBe(2)
  })

  it('draws an empty chart and a single bar', () => {
    const empty = svgHost()
    expect(renderBarChart(empty, [])).toEqual([])
    expect(empty.innerHTML).toContain('<svg')
    expect(empty.innerHTML).not.toContain('<rect ')

    const single = svgHost()
    expect(renderBarChart(single, [4])).toHaveLength(1)
    expect(single.innerHTML.match(/<rect /g)?.length).toBe(1)
  })

  it('draws bars onto a caller-provided canvas', () => {
    const fills: Array<{ x: number; y: number; width: number; height: number }> = []
    const canvas = {
      width: 280,
      height: 160,
      getContext() {
        return {
          fillStyle: '',
          strokeStyle: '',
          lineWidth: 1,
          clearRect() {},
          fillRect(x: number, y: number, width: number, height: number) {
            fills.push({ x, y, width, height })
          },
          beginPath() {},
          moveTo() {},
          lineTo() {},
          stroke() {},
        }
      },
    }
    const bars = renderBarChart(canvas, [3, 6], { width: 280, height: 160 })
    expect(bars).toHaveLength(2)
    expect(fills).toHaveLength(2)
  })
})
