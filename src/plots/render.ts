import { barChartBars, linePlotLayout, linePlotPoints, plotSize } from './series.ts'
import { barChartSvg, linePlotSvg } from './svg.ts'
import type { Bar, CanvasPlotContext, LinePoint, PlotContainer, PlotSize } from './types.ts'

const LINE = '#2457d6'
const BAR = '#1f7a4d'
const INK = '#1c1915'

export function renderLinePlot(
  container: PlotContainer,
  values: readonly number[],
  size?: Partial<PlotSize>,
): LinePoint[] {
  const points = linePlotPoints(values)
  const box = plotSize(size ?? containerSize(container))
  if (!drawLineOnCanvas(container, points, box)) {
    container.innerHTML = linePlotSvg(points, box)
  }
  void mountFunctionPlot(container, points, box)
  return points
}

export function renderBarChart(
  container: PlotContainer,
  values: readonly number[],
  size?: Partial<PlotSize>,
): Bar[] {
  const box = plotSize(size ?? containerSize(container))
  const bars = barChartBars(values, box)
  if (!drawBarsOnCanvas(container, bars, box)) {
    container.innerHTML = barChartSvg(bars, box)
  }
  return bars
}

async function mountFunctionPlot(
  container: PlotContainer,
  points: readonly LinePoint[],
  size: PlotSize,
): Promise<void> {
  if (!canMountFunctionPlot(container)) return
  try {
    const loaded = await import('function-plot')
    const plot = functionPlotFrom(loaded)
    if (!plot) return
    plot({
      target: container as HTMLElement,
      width: size.width,
      height: size.height,
      grid: true,
      xAxis: { domain: paddedDomain(points.map((point) => point.x), [-0.5, 0.5]) },
      yAxis: { domain: paddedDomain(points.map((point) => point.y), [0, 1]) },
      data: [
        {
          points: points.map((point) => [point.x, point.y]),
          fnType: 'points',
          graphType: points.length >= 2 ? 'polyline' : 'scatter',
        },
      ],
    })
  } catch {
    // Node tests and incomplete hosts keep the SVG or canvas drawing.
  }
}

function functionPlotFrom(loaded: { default: unknown }): ((options: unknown) => unknown) | undefined {
  if (typeof loaded.default === 'function') {
    return loaded.default as (options: unknown) => unknown
  }
  if (loaded.default && typeof loaded.default === 'object' && 'default' in loaded.default) {
    const nested = (loaded.default as { default: unknown }).default
    if (typeof nested === 'function') return nested as (options: unknown) => unknown
  }
  return undefined
}

function canMountFunctionPlot(container: PlotContainer): boolean {
  return typeof document !== 'undefined' && typeof container.querySelector === 'function'
}

function drawLineOnCanvas(
  container: PlotContainer,
  points: readonly LinePoint[],
  size: PlotSize,
): boolean {
  const context = canvasContext(container)
  if (!context) return false
  prepareCanvas(container, context, size)
  const laidOut = linePlotLayout(points, size)
  context.strokeStyle = LINE
  context.lineWidth = 2
  if (laidOut.length >= 2) {
    context.beginPath()
    const first = laidOut[0]
    if (first) context.moveTo(first.x, first.y)
    for (let index = 1; index < laidOut.length; index += 1) {
      const point = laidOut[index]
      if (point) context.lineTo(point.x, point.y)
    }
    context.stroke()
  }
  context.fillStyle = LINE
  for (const point of laidOut) {
    context.beginPath()
    if (context.arc && context.fill) {
      context.arc(point.x, point.y, 3, 0, Math.PI * 2)
      context.fill()
    } else {
      context.fillRect(point.x - 2, point.y - 2, 4, 4)
    }
  }
  return true
}

function drawBarsOnCanvas(container: PlotContainer, bars: readonly Bar[], size: PlotSize): boolean {
  const context = canvasContext(container)
  if (!context) return false
  prepareCanvas(container, context, size)
  context.fillStyle = BAR
  for (const bar of bars) {
    context.fillRect(bar.x, bar.y, bar.width, Math.max(bar.height, 0))
  }
  return true
}

function canvasContext(container: PlotContainer): CanvasPlotContext | null {
  if (typeof container.getContext !== 'function') return null
  const canvasLike = typeof container.width === 'number' && typeof container.height === 'number'
  if (!canvasLike) return null
  return container.getContext('2d')
}

function prepareCanvas(container: PlotContainer, context: CanvasPlotContext, size: PlotSize): void {
  container.width = size.width
  container.height = size.height
  context.clearRect(0, 0, size.width, size.height)
  context.strokeStyle = INK
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(28, 12)
  context.lineTo(28, size.height - 24)
  context.lineTo(size.width - 12, size.height - 24)
  context.stroke()
}

function containerSize(container: PlotContainer): Partial<PlotSize> {
  return {
    width: container.clientWidth || container.width,
    height: container.clientHeight || container.height,
  }
}

function paddedDomain(values: readonly number[], fallback: [number, number]): [number, number] {
  if (values.length === 0) return fallback
  let min = values[0] ?? fallback[0]
  let max = min
  for (const value of values) {
    if (value < min) min = value
    if (value > max) max = value
  }
  if (min === max) return [min - 1, max + 1]
  const pad = (max - min) * 0.1
  return [min - pad, max + pad]
}
