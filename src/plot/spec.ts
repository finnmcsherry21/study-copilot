export interface PlotSpec {
  fn: string
  width: number
  height: number
}

export function samplePlot(fn = 'x^2'): PlotSpec {
  const trimmed = fn.trim()
  if (trimmed.length === 0) throw new Error('A plot needs a function.')
  return { fn: trimmed, width: 280, height: 160 }
}
