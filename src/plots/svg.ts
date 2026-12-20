import { linePlotLayout, plotBox } from './series.ts'
import type { Bar, LinePoint, PlotSize } from './types.ts'

const INK = '#1c1915'
const LINE = '#2457d6'
const BAR = '#1f7a4d'
const GRID = '#d6d1c7'

export function linePlotSvg(points: readonly LinePoint[], size?: Partial<PlotSize>): string {
  const box = plotBox(size)
  const laidOut = linePlotLayout(points, box)
  const polyline =
    laidOut.length >= 2
      ? `<polyline fill="none" stroke="${LINE}" stroke-width="2" points="${laidOut
          .map((point) => `${round(point.x)},${round(point.y)}`)
          .join(' ')}" />`
      : ''
  const dots = laidOut
    .map(
      (point) =>
        `<circle cx="${round(point.x)}" cy="${round(point.y)}" r="3" fill="${LINE}" />`,
    )
    .join('')
  return svgRoot(box.width, box.height, `${axes(box)}${polyline}${dots}`)
}

export function barChartSvg(bars: readonly Bar[], size?: Partial<PlotSize>): string {
  const box = plotBox(size)
  const rects = bars
    .map(
      (bar) =>
        `<rect x="${round(bar.x)}" y="${round(bar.y)}" width="${round(bar.width)}" height="${round(Math.max(bar.height, 0))}" fill="${BAR}" />`,
    )
    .join('')
  return svgRoot(box.width, box.height, `${axes(box)}${rects}`)
}

function svgRoot(width: number, height: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">${body}</svg>`
}

function axes(box: { width: number; height: number; left: number; right: number; top: number; bottom: number }): string {
  const x1 = box.left
  const y1 = box.height - box.bottom
  const x2 = box.width - box.right
  const y2 = box.top
  return `<line x1="${x1}" y1="${y2}" x2="${x1}" y2="${y1}" stroke="${INK}" /><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y1}" stroke="${INK}" /><line x1="${x1}" y1="${(y1 + y2) / 2}" x2="${x2}" y2="${(y1 + y2) / 2}" stroke="${GRID}" />`
}

function round(value: number): string {
  return (Math.round(value * 100) / 100).toString()
}
