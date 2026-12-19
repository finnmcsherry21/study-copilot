import { describe, expect, it } from 'vitest'
import {
  checkCalculusStep,
  checkDerivativeStep,
  checkIntegralStep,
  checkLimitStep,
} from '../../src/checker/calculus'

describe('calculus checker', () => {
  it('accepts a correct derivative and flags a wrong one', () => {
    expect(checkDerivativeStep('x^2', '2*x')).toEqual({ ok: true, issues: [] })
    expect(checkDerivativeStep('x^2', '2x').ok).toBe(true)
    const wrong = checkDerivativeStep('x^2', 'x')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts an equivalent derivative form and flags a chain-rule miss', () => {
    expect(checkDerivativeStep('(x+1)^2', '2*(x+1)').ok).toBe(true)
    expect(checkDerivativeStep('(x+1)^2', '2*x+2').ok).toBe(true)
    expect(checkDerivativeStep('sin(x^2)', '2*x*cos(x^2)').ok).toBe(true)
    const missedChain = checkDerivativeStep('sin(x^2)', 'cos(x^2)')
    expect(missedChain.ok).toBe(false)
    expect(missedChain.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('flags a sign error on a derivative', () => {
    expect(checkDerivativeStep('cos(x)', '-sin(x)').ok).toBe(true)
    const wrongSign = checkDerivativeStep('cos(x)', 'sin(x)')
    expect(wrongSign.ok).toBe(false)
    expect(wrongSign.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts a correct integral, with or without C, and flags a wrong one', () => {
    expect(checkIntegralStep('2*x', 'x^2').ok).toBe(true)
    expect(checkIntegralStep('2*x', 'x^2 + C').ok).toBe(true)
    expect(checkIntegralStep('x^2', '(1/3)*x^3 + C').ok).toBe(true)
    expect(checkIntegralStep('x^2', 'x^3/3').ok).toBe(true)
    const wrong = checkIntegralStep('2*x', 'x^2 + x')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('flags a sign error on an integral', () => {
    expect(checkIntegralStep('cos(x)', 'sin(x)+C').ok).toBe(true)
    const wrong = checkIntegralStep('cos(x)', '-sin(x)')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts a correct limit and flags a wrong one', () => {
    expect(checkLimitStep('sin(x)/x', '1', '0').ok).toBe(true)
    expect(checkLimitStep('(x^2-1)/(x-1)', '2', '1').ok).toBe(true)
    const wrong = checkLimitStep('sin(x)/x', '0', '0')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts a correct calculus line and flags a wrong line', () => {
    expect(checkCalculusStep('diff(x^2) = 2*x')).toEqual({ ok: true, issues: [] })
    expect(checkCalculusStep('integrate(2*x) = x^2 + C').ok).toBe(true)
    expect(checkCalculusStep('limit(sin(x)/x, x, 0) = 1').ok).toBe(true)
    expect(checkCalculusStep('d/dx(x^3) = 3*x^2').ok).toBe(true)
    const wrong = checkCalculusStep('diff(x^2) = x')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('accepts consecutive calculus lines that rewrite a correct result', () => {
    expect(checkCalculusStep('diff(x^2) = 2*x', '2*x = x+x')).toEqual({ ok: true, issues: [] })
    expect(checkCalculusStep('diff((x+1)^2) = 2*(x+1)', '2*(x+1) = 2*x+2').ok).toBe(true)
    expect(checkCalculusStep('integrate(2*x) = x^2 + C', 'x^2 + C = x^2+C').ok).toBe(true)
  })

  it('flags a consecutive line that does not follow', () => {
    const wrong = checkCalculusStep('diff(x^2) = 2*x', '2*x = x')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('flags a consecutive pair whose first calculus line is already wrong', () => {
    const wrong = checkCalculusStep('diff(x^2) = x', 'x = x')
    expect(wrong.ok).toBe(false)
    expect(wrong.issues.some((issue) => issue.kind === 'algebra')).toBe(true)
  })

  it('stays synchronous and inside the local latency budget', () => {
    checkDerivativeStep('x^2', '2*x')
    checkIntegralStep('2*x', 'x^2+C')
    checkLimitStep('sin(x)/x', '1', '0')
    checkCalculusStep('diff(x^2) = 2*x', '2*x = x+x')

    const samples = 20
    const started = performance.now()
    for (let index = 0; index < samples; index += 1) {
      checkDerivativeStep('x^2', '2*x')
      checkIntegralStep('2*x', 'x^2+C')
      checkLimitStep('(x^2-1)/(x-1)', '2', '1')
      checkCalculusStep('diff(x^2) = 2*x', '2*x = x+x')
    }
    const averageMs = (performance.now() - started) / samples
    expect(averageMs).toBeLessThan(50)
  })
})
