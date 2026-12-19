import type { Bar, LinePoint, PlotBox, PlotSize } from './types.ts'

export const DEFAULT_PLOT_SIZE: PlotSize = { width: 280, height: 160 }

const PAD = { left: 28, right: 12, top: 12, bottom: 24 }

export function plotSize(size?: Partial<PlotSize>): PlotSize {
  const width = finiteOr(size?.width, DEFAULT_PLOT_SIZE.width)
  const height = finiteOr(size?.height, DEFAULT_PLOT_SIZE.height)
  return {
    width: Math.max(width, 40),
    height: Math.max(height, 40),
  }
}

export function plotBox(size?: Partial<PlotSize>): PlotBox {
  const { width, height } = plotSize(size)
  return { width, height, ...PAD }
}

/** Index on x, the number on y. Non-finite values are dropped. */
export function linePlotPoints(values: readonly number[]): LinePoint[] {
  const points: LinePoint[] = []
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index]
    if (value === undefined || !Number.isFinite(value)) continue
    points.push({ x: index, y: value })
  }
  return points
}

/** One bar per finite number, laid out in the plot box. */
export function barChartBars(values: readonly number[], size?: Partial<PlotSize>): Bar[] {
  const series = finiteSeries(values)
  if (series.length === 0) return []

  const box = plotBox(size)
  const innerWidth = box.width - box.left - box.right
  const innerHeight = box.height - box.top - box.bottom
  const domain = valueDomain(series.map((item) => item.value))
  const slot = innerWidth / series.length
  const width = Math.max(slot * 0.7, 1)
  const zeroY = mapY(0, domain, box.top, innerHeight)

  return series.map((item, slotIndex) => {
    const valueY = mapY(item.value, domain, box.top, innerHeight)
    const y = Math.min(valueY, zeroY)
    const height = Math.abs(zeroY - valueY)
    return {
      index: item.index,
      value: item.value,
      x: box.left + slotIndex * slot + (slot - width) / 2,
      y,
      width,
      height,
    }
  })
}

export function linePlotLayout(
  points: readonly LinePoint[],
  size?: Partial<PlotSize>,
): { x: number; y: number }[] {
  if (points.length === 0) return []
  const box = plotBox(size)
  const innerWidth = box.width - box.left - box.right
  const innerHeight = box.height - box.top - box.bottom
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const xDomain = indexDomain(xs)
  const yDomain = valueDomain(ys)
  return points.map((point) => ({
    x: mapX(point.x, xDomain, box.left, innerWidth),
    y: mapY(point.y, yDomain, box.top, innerHeight),
  }))
}

function finiteSeries(values: readonly number[]): { index: number; value: number }[] {
  const series: { index: number; value: number }[] = []
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index]
    if (value === undefined || !Number.isFinite(value)) continue
    series.push({ index, value })
  }
  return series
}

function valueDomain(values: readonly number[]): { min: number; max: number } {
  let min = 0
  let max = 0
  for (const value of values) {
    if (value < min) min = value
    if (value > max) max = value
  }
  if (min === max) {
    if (min === 0) return { min: 0, max: 1 }
    const pad = Math.abs(min) * 0.1 || 1
    return { min: min - pad, max: max + pad }
  }
  return { min, max }
}

function indexDomain(values: readonly number[]): { min: number; max: number } {
  if (values.length === 0) return { min: 0, max: 1 }
  let min = values[0] ?? 0
  let max = min
  for (const value of values) {
    if (value < min) min = value
    if (value > max) max = value
  }
  if (min === max) return { min: min - 0.5, max: max + 0.5 }
  return { min, max }
}

function mapX(value: number, domain: { min: number; max: number }, left: number, width: number): number {
  const span = domain.max - domain.min || 1
  return left + ((value - domain.min) / span) * width
}

function mapY(value: number, domain: { min: number; max: number }, top: number, height: number): number {
  const span = domain.max - domain.min || 1
  return top + (1 - (value - domain.min) / span) * height
}

function finiteOr(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? value : fallback
}
