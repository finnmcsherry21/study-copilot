import { describe, expect, it } from 'vitest'
import { demoProblems, stepsInOrder } from '../../src/demo'

describe('demo problems', () => {
  it('walks the algebra chain and flags 2x = -2', () => {
    const algebra = demoProblems().find((problem) => problem.id === 'algebra')
    expect(algebra).toBeDefined()
    const steps = stepsInOrder(algebra!)
    expect(steps.map((step) => step.next)).toEqual(['2x - 6 = 4', '2x = 10', '2x = -2'])
    expect(steps.at(-1)).toMatchObject({ previous: '2x - 6 = 4', expected: 'broken' })
  })

  it('includes a statics problem and an ohms law problem', () => {
    const titles = demoProblems().map((problem) => problem.id)
    expect(titles).toEqual(['algebra', 'statics', 'ohms'])
    for (const problem of demoProblems()) {
      expect(stepsInOrder(problem).length).toBeGreaterThanOrEqual(3)
    }
  })
})
