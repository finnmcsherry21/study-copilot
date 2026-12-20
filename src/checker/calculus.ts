import { derivative, expand, integrate, simplify } from '../math-engine'
import { evaluate, parse } from 'mathjs'
import { checkAlgebraStep } from './algebra'
import type { CheckResult } from './types'

const CALCULUS_CHARACTERS = /^[\d\s.a-zA-Z+\-*/^=(),']+$/

const SYNTAX_MESSAGE =
  'Write a calculus line the checker can read, like diff(x^2) = 2*x.'

const BROKEN_DERIVATIVE =
  'That derivative does not match the expression. Check the power, the sign, and the chain rule.'

const BROKEN_INTEGRAL =
  'That integral does not match the expression. Differentiate your answer and compare, including the sign.'

const BROKEN_LIMIT =
  'That limit does not match the expression. Check the value the expression approaches.'

const BROKEN_STEP =
  'That step does not follow from the line above. Check the calculus result and the rewrite.'

const SAMPLE_POINTS = [0.3, 0.7, 1.1, 1.6, 2.2, -0.4, -1.3, 2.8]
const MATCH_TOLERANCE = 1e-6
const LIMIT_STEPS = [1e-3, 1e-4, 1e-5, 1e-6]

interface Equation {
  left: string
  right: string
}

interface DerivativeCall {
  expression: string
  variable: string
}

interface IntegralCall {
  expression: string
  variable: string
}

interface LimitCall {
  expression: string
  variable: string
  point: string
}

function pass(): CheckResult {
  return { ok: true, issues: [] }
}

function fail(message: string, kind: 'algebra' | 'syntax'): CheckResult {
  return { ok: false, issues: [{ kind, message }] }
}

function readable(text: string): boolean {
  const trimmed = text.trim()
  return trimmed.length > 0 && CALCULUS_CHARACTERS.test(trimmed)
}

function splitEquation(line: string): Equation | undefined {
  const parts = line.split('=')
  if (parts.length !== 2) return undefined
  const left = parts[0]?.trim() ?? ''
  const right = parts[1]?.trim() ?? ''
  if (left.length === 0 || right.length === 0) return undefined
  return { left, right }
}

function matchingParen(text: string, openIndex: number): number {
  let depth = 0
  for (let index = openIndex; index < text.length; index += 1) {
    const char = text[index]
    if (char === '(') depth += 1
    if (char === ')') {
      depth -= 1
      if (depth === 0) return index
    }
  }
  return -1
}

function splitArgs(text: string): string[] | undefined {
  const args: string[] = []
  let current = ''
  let depth = 0
  for (const char of text) {
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (depth < 0) return undefined
    if (char === ',' && depth === 0) {
      const piece = current.trim()
      if (piece.length === 0) return undefined
      args.push(piece)
      current = ''
      continue
    }
    current += char
  }
  if (depth !== 0) return undefined
  const last = current.trim()
  if (last.length === 0) return undefined
  args.push(last)
  return args
}

function callArgs(text: string, names: readonly string[]): string[] | undefined {
  const trimmed = text.trim()
  for (const name of names) {
    if (!trimmed.toLowerCase().startsWith(`${name}(`)) continue
    const open = trimmed.indexOf('(')
    const close = matchingParen(trimmed, open)
    if (close !== trimmed.length - 1) return undefined
    return splitArgs(trimmed.slice(open + 1, close))
  }
  return undefined
}

function parseDerivative(text: string): DerivativeCall | undefined {
  const trimmed = text.trim()
  const named = callArgs(trimmed, ['diff', 'derivative'])
  if (named) {
    const expression = named[0]
    if (!expression) return undefined
    return { expression, variable: named[1] ?? 'x' }
  }

  const leibniz = trimmed.match(/^d\/d([a-zA-Z])\s*(?:\((.+)\)|(.+))$/)
  if (leibniz?.[1]) {
    const expression = (leibniz[2] ?? leibniz[3] ?? '').trim()
    if (expression.length === 0) return undefined
    return { expression, variable: leibniz[1] }
  }

  const prime = trimmed.match(/^([a-zA-Z])'$/)
  if (prime?.[1]) return { expression: prime[1], variable: 'x' }
  return undefined
}

function parseIntegral(text: string): IntegralCall | undefined {
  const named = callArgs(text, ['integrate', 'integral', 'int'])
  if (!named) return undefined
  const expression = named[0]
  if (!expression) return undefined
  return { expression, variable: named[1] ?? 'x' }
}

function parseLimit(text: string): LimitCall | undefined {
  const named = callArgs(text, ['limit', 'lim'])
  if (!named) return undefined
  if (named.length === 2 && named[0] && named[1]) {
    return { expression: named[0], variable: 'x', point: named[1] }
  }
  if (named.length >= 3 && named[0] && named[1] && named[2]) {
    return { expression: named[0], variable: named[1], point: named[2] }
  }
  return undefined
}

function looksLikeCalculus(text: string): boolean {
  return Boolean(parseDerivative(text) || parseIntegral(text) || parseLimit(text))
}

function trySimplify(expression: string): string | undefined {
  try {
    return simplify(expression)
  } catch {
    return undefined
  }
}

function tryExpand(expression: string): string | undefined {
  try {
    return expand(expression)
  } catch {
    return undefined
  }
}

function symbolicZero(expression: string): boolean {
  const simplified = trySimplify(expression)
  if (simplified === '0') return true
  const expanded = tryExpand(expression)
  return expanded === '0'
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'boolean') return undefined
  if (value && typeof value === 'object' && 're' in value) {
    const complex = value as { re?: unknown; im?: unknown }
    if (typeof complex.re === 'number' && typeof complex.im === 'number' && Math.abs(complex.im) <= MATCH_TOLERANCE) {
      return Number.isFinite(complex.re) ? complex.re : undefined
    }
  }
  return undefined
}

function evaluateAt(expression: string, variable: string, point: number): number | undefined {
  try {
    return asNumber(evaluate(expression, { [variable]: point }))
  } catch {
    try {
      return asNumber(parse(expression).evaluate({ [variable]: point }))
    } catch {
      return undefined
    }
  }
}

function closeEnough(left: number, right: number): boolean {
  const scale = Math.max(1, Math.abs(left), Math.abs(right))
  return Math.abs(left - right) <= MATCH_TOLERANCE * scale
}

function numericMatch(left: string, right: string, variable: string): boolean | undefined {
  let compared = 0
  for (const point of SAMPLE_POINTS) {
    const a = evaluateAt(left, variable, point)
    const b = evaluateAt(right, variable, point)
    if (a === undefined || b === undefined) continue
    compared += 1
    if (!closeEnough(a, b)) return false
  }
  if (compared >= 3) return true
  return undefined
}

function expressionsMatch(left: string, right: string, variable = 'x'): boolean {
  if (left.trim() === right.trim()) return true
  const simplifiedLeft = trySimplify(left)
  const simplifiedRight = trySimplify(right)
  if (simplifiedLeft && simplifiedRight && simplifiedLeft === simplifiedRight) return true
  if (symbolicZero(`(${left})-(${right})`)) return true
  const expandedLeft = tryExpand(left)
  const expandedRight = tryExpand(right)
  if (expandedLeft && expandedRight && expandedLeft === expandedRight) return true
  return numericMatch(left, right, variable) === true
}

function valuesMatch(actual: string, claimed: string, variable: string): boolean {
  if (expressionsMatch(actual, claimed, variable)) return true
  const actualNumber = Number(actual)
  const claimedNumber = Number(claimed)
  if (Number.isFinite(actualNumber) && Number.isFinite(claimedNumber)) {
    return closeEnough(actualNumber, claimedNumber)
  }
  const actualValue = evaluateAt(actual, variable, 0)
  const claimedValue = evaluateAt(claimed, variable, 0)
  if (actualValue !== undefined && claimedValue !== undefined && !/[a-zA-Z]/.test(actual) && !/[a-zA-Z]/.test(claimed)) {
    return closeEnough(actualValue, claimedValue)
  }
  return false
}

function parsePoint(point: string): number | 'inf' | '-inf' | undefined {
  const trimmed = point.trim().toLowerCase()
  if (trimmed === 'inf' || trimmed === '+inf' || trimmed === 'infinity' || trimmed === '+infinity') {
    return 'inf'
  }
  if (trimmed === '-inf' || trimmed === '-infinity') return '-inf'
  const value = Number(trimmed)
  if (Number.isFinite(value)) return value
  const evaluated = evaluateAt(trimmed, 'x', 0)
  return evaluated
}

function evaluateLimitSide(
  expression: string,
  variable: string,
  point: number,
  direction: -1 | 1,
): number | undefined {
  const samples: number[] = []
  for (const step of LIMIT_STEPS) {
    const value = evaluateAt(expression, variable, point + direction * step)
    if (value === undefined) return undefined
    samples.push(value)
  }
  const last = samples.at(-1)
  const previous = samples.at(-2)
  if (last === undefined || previous === undefined) return undefined
  if (!closeEnough(last, previous) && Math.abs(last) < 1e6) return undefined
  return last
}

function evaluateAtInfinity(expression: string, variable: string, sign: 1 | -1): number | undefined {
  const samples: number[] = []
  for (const magnitude of [1e3, 1e4, 1e5, 1e6]) {
    const value = evaluateAt(expression, variable, sign * magnitude)
    if (value === undefined) return undefined
    samples.push(value)
  }
  const last = samples.at(-1)
  const previous = samples.at(-2)
  if (last === undefined || previous === undefined) return undefined
  if (!closeEnough(last, previous) && Math.abs(last) < 1e6) return undefined
  return last
}

function computeLimit(call: LimitCall): string | undefined {
  const simplified = trySimplify(call.expression) ?? call.expression
  const point = parsePoint(call.point)
  if (point === undefined) return undefined

  if (point === 'inf' || point === '-inf') {
    const value = evaluateAtInfinity(simplified, call.variable, point === 'inf' ? 1 : -1)
    if (value === undefined) return undefined
    if (Math.abs(value) > 1e8) return value > 0 ? 'inf' : '-inf'
    return String(value)
  }

  const substituted = evaluateAt(simplified, call.variable, point)
  if (substituted !== undefined) return String(substituted)

  const left = evaluateLimitSide(simplified, call.variable, point, -1)
  const right = evaluateLimitSide(simplified, call.variable, point, 1)
  if (left === undefined || right === undefined) return undefined
  if (!closeEnough(left, right)) return undefined
  return String((left + right) / 2)
}

function claimedLimitMatch(computed: string, claimed: string): boolean {
  const computedPoint = parsePoint(computed)
  const claimedPoint = parsePoint(claimed)
  if (computedPoint === 'inf' || computedPoint === '-inf' || claimedPoint === 'inf' || claimedPoint === '-inf') {
    return computedPoint === claimedPoint
  }
  if (typeof computedPoint === 'number' && typeof claimedPoint === 'number') {
    return closeEnough(computedPoint, claimedPoint)
  }
  return valuesMatch(computed, claimed, 'x')
}

function stripIntegrationConstant(expression: string, variable: string): string {
  const trimmed = expression.trim()
  const match = trimmed.match(/^(.*?)([+-]\s*[A-Za-z])$/)
  if (!match?.[1] || !match[2]) return trimmed
  const symbol = match[2].replace(/[+\-\s]/g, '')
  if (symbol === variable) return trimmed
  const head = match[1].trim()
  return head.length > 0 ? head : trimmed
}

/**
 * Check a claimed derivative. `source` is the expression being differentiated,
 * and `claimed` is the student's result. Equivalent rewrites such as `2x` and
 * `2*x` both pass. The check is synchronous and stays on the device.
 */
export function checkDerivativeStep(source: string, claimed: string, variable = 'x'): CheckResult {
  if (!readable(source) || !readable(claimed)) {
    return fail(`Could not read that derivative. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  try {
    const expected = derivative(source, variable)
    return expressionsMatch(expected, claimed, variable) ? pass() : fail(BROKEN_DERIVATIVE, 'algebra')
  } catch {
    return fail(`Could not read that derivative. ${SYNTAX_MESSAGE}`, 'syntax')
  }
}

/**
 * Check a claimed antiderivative. A missing constant of integration still
 * passes, and `+ C` is accepted. The check differentiates the claimed answer
 * with the symbolic engine and confirms it matches the integrand, then uses
 * math.js samples when the rewritten forms still need a numeric look.
 */
export function checkIntegralStep(source: string, claimed: string, variable = 'x'): CheckResult {
  if (!readable(source) || !readable(claimed)) {
    return fail(`Could not read that integral. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  try {
    const stripped = stripIntegrationConstant(claimed, variable)
    const recovered = derivative(stripped, variable)
    if (expressionsMatch(recovered, source, variable)) return pass()
    const expected = integrate(source, variable)
    if (expressionsMatch(expected, stripped, variable)) return pass()
    return fail(BROKEN_INTEGRAL, 'algebra')
  } catch {
    return fail(`Could not read that integral. ${SYNTAX_MESSAGE}`, 'syntax')
  }
}

/**
 * Check a claimed limit. The expression is simplified symbolically first, then
 * math.js evaluates a determinate value or samples both sides of the point.
 */
export function checkLimitStep(
  expression: string,
  claimed: string,
  point: string,
  variable = 'x',
): CheckResult {
  if (!readable(expression) || !readable(claimed) || !readable(point) || !readable(variable)) {
    return fail(`Could not read that limit. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  const computed = computeLimit({ expression, variable, point })
  if (computed === undefined) {
    return fail(`Could not read that limit. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  return claimedLimitMatch(computed, claimed) ? pass() : fail(BROKEN_LIMIT, 'algebra')
}

function checkCalculusEquation(line: string): CheckResult | undefined {
  const equation = splitEquation(line)
  if (!equation) return undefined
  const derivativeCall = parseDerivative(equation.left)
  if (derivativeCall) {
    return checkDerivativeStep(derivativeCall.expression, equation.right, derivativeCall.variable)
  }
  const integralCall = parseIntegral(equation.left)
  if (integralCall) {
    return checkIntegralStep(integralCall.expression, equation.right, integralCall.variable)
  }
  const limitCall = parseLimit(equation.left)
  if (limitCall) {
    return checkLimitStep(limitCall.expression, equation.right, limitCall.point, limitCall.variable)
  }
  return undefined
}

function resultSide(line: string): string {
  return splitEquation(line)?.right ?? line.trim()
}

function followsFrom(previous: string, next: string): boolean {
  const previousSide = resultSide(previous)
  const nextEquation = splitEquation(next)
  if (!nextEquation) return expressionsMatch(previousSide, next)
  if (expressionsMatch(previousSide, nextEquation.left) && expressionsMatch(nextEquation.left, nextEquation.right)) {
    return true
  }
  if (expressionsMatch(previousSide, nextEquation.right) && expressionsMatch(nextEquation.left, nextEquation.right)) {
    return true
  }
  const algebra = checkAlgebraStep(previous, next)
  if (algebra.ok) return true
  const previousEquation = splitEquation(previous)
  if (previousEquation && checkAlgebraStep(`${previousEquation.right} = ${previousEquation.right}`, next).ok) {
    return expressionsMatch(previousEquation.right, nextEquation.left) || expressionsMatch(previousEquation.right, nextEquation.right)
  }
  return expressionsMatch(previousSide, nextEquation.right) && (
    expressionsMatch(nextEquation.left, previousSide) || expressionsMatch(nextEquation.left, nextEquation.right)
  )
}

/**
 * Check one calculus line, or a pair of consecutive lines. A single line such
 * as `diff(x^2) = 2*x` is accepted or flagged on its own. Two lines are
 * accepted when the first result is right and the second line rewrites it.
 */
export function checkCalculusStep(previous: string, next?: string): CheckResult {
  const first = previous.trim()
  if (!readable(first)) {
    return fail(`Could not read the earlier line. ${SYNTAX_MESSAGE}`, 'syntax')
  }

  if (next === undefined) {
    return checkCalculusEquation(first) ?? fail(`Could not read that calculus line. ${SYNTAX_MESSAGE}`, 'syntax')
  }

  const second = next.trim()
  if (!readable(second)) {
    return fail(`Could not read the new line. ${SYNTAX_MESSAGE}`, 'syntax')
  }

  const firstCheck = checkCalculusEquation(first)
  const secondCheck = checkCalculusEquation(second)

  if (firstCheck && !firstCheck.ok) return firstCheck
  if (secondCheck && !secondCheck.ok) return secondCheck

  if (firstCheck?.ok && secondCheck?.ok) {
    return expressionsMatch(resultSide(first), resultSide(second)) ? pass() : fail(BROKEN_STEP, 'algebra')
  }

  if (firstCheck?.ok) {
    return followsFrom(first, second) ? pass() : fail(BROKEN_STEP, 'algebra')
  }

  if (secondCheck?.ok) {
    const firstSide = resultSide(first)
    const call = parseDerivative(splitEquation(second)?.left ?? '')
      ?? parseIntegral(splitEquation(second)?.left ?? '')
    if (call && expressionsMatch(firstSide, call.expression)) return pass()
    const limitCall = parseLimit(splitEquation(second)?.left ?? '')
    if (limitCall && expressionsMatch(firstSide, limitCall.expression)) return pass()
  }

  if (!looksLikeCalculus(splitEquation(first)?.left ?? first) && !looksLikeCalculus(splitEquation(second)?.left ?? second)) {
    return checkAlgebraStep(first, second)
  }

  return fail(BROKEN_STEP, 'algebra')
}
