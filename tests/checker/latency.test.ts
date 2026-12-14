import { describe, expect, it } from 'vitest'
import { checkAlgebraStep } from '../../src/checker'

describe('checker latency', () => {
  it('finishes a warmed-up algebra check inside the local budget', () => {
    checkAlgebraStep('2(x-3)=4', '2x-6=4')

    const samples = 20
    const started = performance.now()
    for (let index = 0; index < samples; index += 1) {
      checkAlgebraStep('2x - 6 = 4', '2x = -2')
    }
    const averageMs = (performance.now() - started) / samples

    expect(averageMs).toBeLessThan(50)
  })
})
