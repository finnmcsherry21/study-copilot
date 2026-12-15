import nerdamer from 'nerdamer'

function text(value: { toString(): string }): string {
  return value.toString()
}

export function derivative(expression: string, variable = 'x'): string {
  return text(nerdamer(expression).diff(variable))
}

export function integrate(expression: string, variable = 'x'): string {
  return text(nerdamer(expression).integrate(variable))
}

export function simplify(expression: string): string {
  return text(nerdamer(expression).simplify())
}

export function expand(expression: string): string {
  return text(nerdamer(expression).expand())
}

export function solve(expression: string, variable = 'x'): string {
  const parsed = nerdamer(expression) as { solveFor(name: string): { toString(): string } }
  return text(parsed.solveFor(variable))
}

/** A student's claimed derivative matches the symbolic result. */
export function derivativeMatches(expression: string, claimed: string, variable = 'x'): boolean {
  return derivative(expression, variable) === claimed
}
