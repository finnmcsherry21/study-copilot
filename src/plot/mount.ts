import type { PlotSpec } from './spec.ts'

export async function mountPlot(target: HTMLElement, spec: PlotSpec): Promise<void> {
  const module = await import('function-plot')
  module.default({
    target,
    width: spec.width,
    height: spec.height,
    grid: true,
    xAxis: { domain: [-6, 6] },
    yAxis: { domain: [-2, 10] },
    data: [{ fn: spec.fn }],
  })
}
