import { describe, expect, it } from 'vitest'
import { samplePlot } from '../../src/plot'

describe('plot spec', () => {
  it('describes a sample curve and rejects a blank function', () => {
    expect(samplePlot()).toEqual({ fn: 'x^2', width: 280, height: 160 })
    expect(() => samplePlot('   ')).toThrow(/function/)
  })
})