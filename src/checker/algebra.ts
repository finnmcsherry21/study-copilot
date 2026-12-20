import {
  parse,
  rationalize,
  symbolicEqual,
  type MathNode,
  type MathType,
} from 'mathjs'
import type { CheckResult } from './types'

const ALGEBRA_CHARACTERS = /^[\d\s.a-zA-Z+\-*/^=()]+$/

const SYNTAX_MESSAGE =
  'Write one equation with a single equals sign, like 2x - 6 = 4.'

const BROKEN_MESSAGE =
  'That step does not follow from the line above. Check the sign and what you added, subtracted, or multiplied on both sides.'

/**
 * math.js subtracts fractions in binary floating point, so a true sum such as
 * 1/2 + 1/3 - 5/6 can come back as about 1e-16 instead of 0.
 */
const RESIDUAL_DUST = 1e-8

interface Residual {
  expression: MathNode
  variables: string[]
  coefficients: number[] | undefined
}

function pass(): CheckResult {
  return { ok: true, issues: [] }
}

function fail(message: string, kind: 'algebra' | 'syntax'): CheckResult {
  return { ok: false, issues: [{ kind, message }] }
}

function splitEquation(equation: string): { left: string; right: string } | undefined {
  const parts = equation.split('=')
  if (parts.length !== 2) return undefined
  const left = parts[0]?.trim() ?? ''
  const right = parts[1]?.trim() ?? ''
  if (left.length === 0 || right.length === 0) return undefined
  return { left, right }
}

function readCoefficients(values: readonly MathType[]): number[] | undefined {
  const numbers: number[] = []
  for (const value of values) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
    numbers.push(value)
  }
  return numbers
}

function toNode(expression: MathNode | string): MathNode {
  return typeof expression === 'string' ? parse(expression) : expression
}

function residualOf(equation: string): Residual | undefined {
  const trimmed = equation.trim()
  if (!ALGEBRA_CHARACTERS.test(trimmed)) return undefined
  const sides = splitEquation(trimmed)
  if (!sides) return undefined
  try {
    const detail = rationalize(`(${sides.left})-(${sides.right})`, {}, true)
    return {
      expression: toNode(detail.expression),
      variables: [...detail.variables],
      coefficients: readCoefficients(detail.coefficients),
    }
  } catch {
    return undefined
  }
}

function isDust(value: number): boolean {
  return Math.abs(value) <= RESIDUAL_DUST
}

function isZero(residual: Residual): boolean {
  if (residual.expression.toString() === '0') return true
  const coefficients = residual.coefficients
  if (
    coefficients !== undefined &&
    coefficients.length > 0 &&
    coefficients.every((value) => isDust(value))
  ) {
    return true
  }
  if (residual.variables.length > 0) return false
  const value = Number(residual.expression.toString())
  return Number.isFinite(value) && isDust(value)
}

function sameVariables(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false
  const a = [...left].sort()
  const b = [...right].sort()
  return a.every((name, index) => name === b[index])
}

function scalarMultiple(left: readonly number[], right: readonly number[]): boolean {
  const length = Math.max(left.length, right.length)
  let ratio: number | undefined
  for (let index = 0; index < length; index += 1) {
    const a = left[index] ?? 0
    const b = right[index] ?? 0
    if (isDust(a) && isDust(b)) continue
    if (isDust(a) || isDust(b)) return false
    const next = a / b
    if (!Number.isFinite(next)) return false
    if (ratio === undefined) {
      ratio = next
      continue
    }
    const scale = Math.max(1, Math.abs(ratio))
    if (Math.abs(next - ratio) > 1e-9 * scale) return false
  }
  return ratio !== undefined && ratio !== 0
}

interface ReadableOperator {
  fn: string
  args: MathNode[]
}

interface Factor {
  coefficient: number
  powers: Map<string, number>
}

function readableOperator(node: MathNode): ReadableOperator | undefined {
  if (node.type !== 'OperatorNode') return undefined
  const candidate = node as MathNode & { fn?: unknown; args?: unknown }
  if (typeof candidate.fn !== 'string' || !Array.isArray(candidate.args)) return undefined
  return { fn: candidate.fn, args: candidate.args as MathNode[] }
}

function unwrap(node: MathNode): MathNode {
  if (node.type !== 'ParenthesisNode') return node
  const content = (node as MathNode & { content?: MathNode }).content
  return content ? unwrap(content) : node
}

function numericConstant(node: MathNode): number | undefined {
  if (node.type !== 'ConstantNode') return undefined
  const value = (node as MathNode & { value?: unknown }).value
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function symbolName(node: MathNode): string | undefined {
  if (node.type !== 'SymbolNode') return undefined
  const name = (node as MathNode & { name?: unknown }).name
  return typeof name === 'string' ? name : undefined
}

function readFactor(node: MathNode): Factor | undefined {
  const current = unwrap(node)
  const numeric = numericConstant(current)
  if (numeric !== undefined) return { coefficient: numeric, powers: new Map() }
  const name = symbolName(current)
  if (name) return { coefficient: 1, powers: new Map([[name, 1]]) }

  const operator = readableOperator(current)
  if (!operator) return undefined
  if (operator.fn === 'unaryMinus' && operator.args[0]) {
    const inner = readFactor(operator.args[0])
    if (!inner) return undefined
    return { coefficient: -inner.coefficient, powers: inner.powers }
  }
  if (operator.fn === 'pow' && operator.args[0] && operator.args[1]) {
    const base = symbolName(unwrap(operator.args[0]))
    const power = numericConstant(unwrap(operator.args[1]))
    if (!base || power === undefined || !Number.isInteger(power) || power < 0) return undefined
    return { coefficient: 1, powers: new Map([[base, power]]) }
  }
  if (operator.fn === 'multiply') {
    let coefficient = 1
    const powers = new Map<string, number>()
    for (const arg of operator.args) {
      const factor = readFactor(arg)
      if (!factor) return undefined
      coefficient *= factor.coefficient
      for (const [factorName, factorPower] of factor.powers) {
        powers.set(factorName, (powers.get(factorName) ?? 0) + factorPower)
      }
    }
    return { coefficient, powers }
  }
  return undefined
}

function monomialKey(powers: ReadonlyMap<string, number>): string {
  return [...powers.entries()]
    .filter((entry) => entry[1] !== 0)
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map(([name, power]) => (power === 1 ? name : `${name}^${power}`))
    .join('*')
}

function collectTerms(node: MathNode, into: Map<string, number>, sign = 1): boolean {
  const current = unwrap(node)
  const operator = readableOperator(current)
  if (operator?.fn === 'add' && operator.args[0] && operator.args[1]) {
    return (
      collectTerms(operator.args[0], into, sign) && collectTerms(operator.args[1], into, sign)
    )
  }
  if (operator?.fn === 'subtract' && operator.args[0] && operator.args[1]) {
    return (
      collectTerms(operator.args[0], into, sign) &&
      collectTerms(operator.args[1], into, -sign)
    )
  }
  if (operator?.fn === 'unaryMinus' && operator.args[0]) {
    return collectTerms(operator.args[0], into, -sign)
  }
  const factor = readFactor(current)
  if (!factor) return false
  const key = monomialKey(factor.powers)
  into.set(key, (into.get(key) ?? 0) + sign * factor.coefficient)
  return true
}

function termCoefficients(expression: MathNode): Map<string, number> | undefined {
  const terms = new Map<string, number>()
  if (!collectTerms(expression, terms)) return undefined
  for (const [key, value] of terms) {
    if (isDust(value)) terms.delete(key)
  }
  return terms
}

function hasVariableTerm(left: ReadonlyMap<string, number>, right: ReadonlyMap<string, number>): boolean {
  for (const key of left.keys()) if (key !== '') return true
  for (const key of right.keys()) if (key !== '') return true
  return false
}

function scalarMultipleTerms(
  left: ReadonlyMap<string, number>,
  right: ReadonlyMap<string, number>,
): boolean {
  if (!hasVariableTerm(left, right)) return false
  const keys = new Set([...left.keys(), ...right.keys()])
  let ratio: number | undefined
  for (const key of keys) {
    const a = left.get(key) ?? 0
    const b = right.get(key) ?? 0
    if (isDust(a) && isDust(b)) continue
    if (isDust(a) || isDust(b)) return false
    const next = a / b
    if (!Number.isFinite(next)) return false
    if (ratio === undefined) {
      ratio = next
      continue
    }
    const scale = Math.max(1, Math.abs(ratio))
    if (Math.abs(next - ratio) > 1e-9 * scale) return false
  }
  return ratio !== undefined && !isDust(ratio)
}

function sameResidual(before: Residual, after: Residual): boolean {
  if (before.expression.toString() === after.expression.toString()) return true
  try {
    return symbolicEqual(before.expression, after.expression)
  } catch {
    return false
  }
}

/**
 * Compare two equation lines. Both lines are rewritten as "left minus right".
 * For one variable, the step is accepted when those polynomials are the same
 * up to a non-zero constant factor, so distributing or dividing both sides
 * still counts. With two or more symbols, math.js omits that coefficient
 * list, so the same test is applied to the monomials of the residual. A
 * residual near 1e-16 still counts as zero, which is what fraction sums
 * leave behind. The function is synchronous and stays on the device.
 */
export function checkAlgebraStep(previous: string, next: string): CheckResult {
  const before = residualOf(previous)
  if (!before) {
    return fail(`Could not read the earlier line. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  const after = residualOf(next)
  if (!after) {
    return fail(`Could not read the new line. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  if (isZero(before) && isZero(after)) return pass()
  if (isZero(before) || isZero(after)) return fail(BROKEN_MESSAGE, 'algebra')

  const beforeCoefficients = before.coefficients
  const afterCoefficients = after.coefficients
  if (
    beforeCoefficients &&
    afterCoefficients &&
    beforeCoefficients.length > 0 &&
    afterCoefficients.length > 0 &&
    before.variables.length <= 1 &&
    after.variables.length <= 1 &&
    sameVariables(before.variables, after.variables)
  ) {
    return scalarMultiple(beforeCoefficients, afterCoefficients)
      ? pass()
      : fail(BROKEN_MESSAGE, 'algebra')
  }

  if (before.variables.length > 1 || after.variables.length > 1) {
    const beforeTerms = termCoefficients(before.expression)
    const afterTerms = termCoefficients(after.expression)
    if (
      beforeTerms &&
      afterTerms &&
      scalarMultipleTerms(beforeTerms, afterTerms)
    ) {
      return pass()
    }
  }

  return sameResidual(before, after) ? pass() : fail(BROKEN_MESSAGE, 'algebra')
}

/**
 * Judge one equation on its own. A numeric identity such as `2 + 2 = 4` holds
 * and `2 + 2 = 5` does not. An equation that still contains a variable is
 * left for the two-line step check, because `2x + 3 = 7` is a problem to
 * solve rather than a false arithmetic claim.
 */
export function checkEquation(equation: string): CheckResult {
  const residual = residualOf(equation)
  if (!residual) {
    return fail(`Could not read the line. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  if (residual.variables.length > 0) return pass()
  return isZero(residual) ? pass() : fail(BROKEN_MESSAGE, 'algebra')
}
