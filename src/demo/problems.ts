export interface DemoStep {
  previous: string
  next: string
  expected: 'ok' | 'broken'
}

export interface DemoProblem {
  id: string
  title: string
  steps: DemoStep[]
}

const problems: readonly DemoProblem[] = [
  {
    id: 'algebra',
    title: 'Distribute 2(x - 3) = 4',
    steps: [
      { previous: '2(x - 3) = 4', next: '2x - 6 = 4', expected: 'ok' },
      { previous: '2x - 6 = 4', next: '2x = 10', expected: 'ok' },
      { previous: '2x - 6 = 4', next: '2x = -2', expected: 'broken' },
    ],
  },
  {
    id: 'statics',
    title: 'Sum the forces on the beam',
    steps: [
      { previous: '10 N + 15 N = R', next: '25 N = R', expected: 'ok' },
      { previous: '25 N = R', next: 'R = 25 N', expected: 'ok' },
      { previous: '10 N', next: '10 N + 2 m', expected: 'broken' },
    ],
  },
  {
    id: 'ohms',
    title: "Ohm's law, V = I R",
    steps: [
      { previous: '12 = 2 * R', next: '2 * R = 12', expected: 'ok' },
      { previous: '12 = 2 * R', next: 'R = 6', expected: 'ok' },
      { previous: '12 = 2 * R', next: 'R = 24', expected: 'broken' },
    ],
  },
]

export function demoProblems(): DemoProblem[] {
  return problems.map((problem) => ({
    ...problem,
    steps: problem.steps.map((step) => ({ ...step })),
  }))
}

export function stepsInOrder(problem: DemoProblem): DemoStep[] {
  return problem.steps.map((step) => ({ ...step }))
}
