import { describe, expect, it } from 'vitest'
import { derivative, derivativeMatches, expand, integrate, simplify, solve } from '../../src/math-engine'

describe('symbolic math engine', () => {
  it('differentiates and integrates known expressions', () => {
    expect(derivative('x^2')).toBe('2*x')
    expect(integrate('2*x')).toBe('x^2')
    expect(simplify('x^2+2*x+1')).toBe('(1+x)^2')
    expect(expand('(x+1)^2')).toBe('1+2*x+x^2')
    expect(solve('x^2-4')).toBe('{2, -2}')
  })

  it('rejects a wrong derivative', () => {
    expect(derivativeMatches('x^2', '2*x')).toBe(true)
    expect(derivativeMatches('x^2', 'x')).toBe(false)
  })
})
