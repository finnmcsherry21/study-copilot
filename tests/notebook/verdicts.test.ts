import { describe, expect, it } from 'vitest'
import { demoProblems } from '../../src/demo'
import { verdictFor } from '../../src/notebook'

function problem(id: string) {
  const found = demoProblems().find((item) => item.id === id)
  if (!found) throw new Error(`missing ${id}`)
  return found
}

describe('notebook demo verdicts', () => {
  it('flags 2x = -2 and accepts the distribution before it', () => {
    const steps = problem('algebra').steps.map((step) => ({
      next: step.next,
      ok: verdictFor(step.previous, step.next).ok,
    }))
    expect(steps).toEqual([
      { next: '2x - 6 = 4', ok: true },
      { next: '2x = 10', ok: true },
      { next: '2x = -2', ok: false },
    ])
  })

  it('flags the broken statics and ohms steps', () => {
    for (const id of ['statics', 'ohms']) {
      const broken = problem(id).steps.find((step) => step.expected === 'broken')
      if (!broken) throw new Error(`missing broken step in ${id}`)
      expect(verdictFor(broken.previous, broken.next).headline).toBe('Broken')
    }
  })
})
