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

function isZero(residual: Residual): boolean {
  if (residual.expression.toString() === '0') return true
  const coefficients = residual.coefficients
  return (
    coefficients !== undefined &&
    coefficients.length > 0 &&
    coefficients.every((value) => value === 0)
  )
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
    if (a === 0 && b === 0) continue
    if (a === 0 || b === 0) return false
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
 * still counts. The function is synchronous and stays on the device.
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

  return sameResidual(before, after) ? pass() : fail(BROKEN_MESSAGE, 'algebra')
}
