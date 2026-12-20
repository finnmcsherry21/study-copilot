import { add, evaluate, lusolve, multiply, type MathCollection } from 'mathjs'
import type { CheckResult } from './types'

const LINEAR_CHARACTERS = /^[\d\s.a-zA-Z+\-*/^=(),;[\]_]+$/

const SYNTAX_MESSAGE =
  'Write a matrix or a 2 by 2 system the checker can read, like [[1, 2], [3, 4]] + [[0, 1], [1, 0]] = [[1, 3], [4, 4]].'

const BROKEN_ADD =
  'That matrix sum does not match. Check each entry, and make sure both matrices have the same size.'

const BROKEN_MULTIPLY =
  'That matrix product does not match. Check the row-by-column products, and make sure the inner sizes agree.'

const BROKEN_SYSTEM =
  'That solution does not satisfy the system. Substitute the values back into both equations.'

const BROKEN_STEP =
  'That step does not follow from the line above. Check the matrix result or the system solution.'

const DIMENSION_ADD =
  'Those matrices cannot be added. Both matrices need the same number of rows and columns.'

const DIMENSION_MULTIPLY =
  'Those matrices cannot be multiplied. The first matrix needs as many columns as the second has rows.'

const MATCH_TOLERANCE = 1e-9

type MatrixOp = 'add' | 'multiply'

interface Equation {
  left: string
  right: string
}

interface MatrixCall {
  op: MatrixOp
  left: string
  right: string
}

function pass(): CheckResult {
  return { ok: true, issues: [] }
}

function fail(message: string, kind: 'algebra' | 'syntax'): CheckResult {
  return { ok: false, issues: [{ kind, message }] }
}

function readable(text: string): boolean {
  const trimmed = text.trim()
  return trimmed.length > 0 && LINEAR_CHARACTERS.test(trimmed)
}

function splitEquation(line: string): Equation | undefined {
  const parts = line.split('=')
  if (parts.length !== 2) return undefined
  const left = parts[0]?.trim() ?? ''
  const right = parts[1]?.trim() ?? ''
  if (left.length === 0 || right.length === 0) return undefined
  return { left, right }
}

function closeEnough(left: number, right: number): boolean {
  const scale = Math.max(1, Math.abs(left), Math.abs(right))
  return Math.abs(left - right) <= MATCH_TOLERANCE * scale
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (value && typeof value === 'object' && 're' in value) {
    const complex = value as { re?: unknown; im?: unknown }
    if (
      typeof complex.re === 'number' &&
      typeof complex.im === 'number' &&
      Math.abs(complex.im) <= MATCH_TOLERANCE
    ) {
      return Number.isFinite(complex.re) ? complex.re : undefined
    }
  }
  return undefined
}

function toArray(value: unknown): unknown {
  if (value && typeof value === 'object' && 'toArray' in value) {
    return (value as { toArray: () => unknown }).toArray()
  }
  if (value && typeof value === 'object' && 'valueOf' in value) {
    const plain = (value as { valueOf: () => unknown }).valueOf()
    if (plain !== value) return plain
  }
  return value
}

function asMatrix(value: unknown): number[][] | undefined {
  const plain = toArray(value)
  if (!Array.isArray(plain) || plain.length === 0) return undefined
  if (plain.every((entry) => asNumber(entry) !== undefined)) {
    const row = plain.map((entry) => asNumber(entry) as number)
    return [row]
  }
  const rows: number[][] = []
  let width: number | undefined
  for (const row of plain) {
    const cells = toArray(row)
    if (!Array.isArray(cells) || cells.length === 0) return undefined
    const numbers: number[] = []
    for (const cell of cells) {
      const number = asNumber(cell)
      if (number === undefined) return undefined
      numbers.push(number)
    }
    if (width === undefined) width = numbers.length
    if (numbers.length !== width) return undefined
    rows.push(numbers)
  }
  return rows
}

function parseMatrix(text: string): number[][] | undefined {
  if (!readable(text)) return undefined
  try {
    return asMatrix(evaluate(text))
  } catch {
    return undefined
  }
}

function sameSize(left: number[][], right: number[][]): boolean {
  return left.length === right.length && (left[0]?.length ?? 0) === (right[0]?.length ?? 0)
}

function matricesMatch(left: number[][], right: number[][]): boolean {
  if (!sameSize(left, right)) return false
  for (let row = 0; row < left.length; row += 1) {
    const leftRow = left[row]
    const rightRow = right[row]
    if (!leftRow || !rightRow) return false
    for (let column = 0; column < leftRow.length; column += 1) {
      const a = leftRow[column]
      const b = rightRow[column]
      if (a === undefined || b === undefined || !closeEnough(a, b)) return false
    }
  }
  return true
}

function applyMatrixOp(op: MatrixOp, left: number[][], right: number[][]): number[][] | undefined {
  try {
    const result = op === 'add' ? add(left, right) : multiply(left, right)
    return asMatrix(result)
  } catch {
    return undefined
  }
}

function matchingBracket(text: string, openIndex: number): number {
  let depth = 0
  for (let index = openIndex; index < text.length; index += 1) {
    const char = text[index]
    if (char === '[') depth += 1
    if (char === ']') {
      depth -= 1
      if (depth === 0) return index
    }
  }
  return -1
}

function parseMatrixCall(text: string): MatrixCall | undefined {
  const trimmed = text.trim()
  if (!trimmed.startsWith('[')) return undefined
  const close = matchingBracket(trimmed, 0)
  if (close < 0) return undefined
  const left = trimmed.slice(0, close + 1).trim()
  const rest = trimmed.slice(close + 1).trim()
  const opChar = rest[0]
  if (opChar !== '+' && opChar !== '*') return undefined
  const right = rest.slice(1).trim()
  if (!right.startsWith('[') || matchingBracket(right, 0) !== right.length - 1) return undefined
  return { op: opChar === '+' ? 'add' : 'multiply', left, right }
}

function splitSystem(text: string): string[] | undefined {
  const pieces = text
    .split(/[;\n]/)
    .map((piece) => piece.trim())
    .filter((piece) => piece.length > 0)
  if (pieces.length !== 2) return undefined
  if (!pieces.every((piece) => splitEquation(piece))) return undefined
  return pieces
}

function variablesIn(text: string): string[] {
  const found = new Set<string>()
  for (const match of text.matchAll(/[a-zA-Z]/g)) {
    const name = match[0]
    if (name) found.add(name)
  }
  return [...found].sort()
}

function evaluateAt(expression: string, values: Record<string, number>): number | undefined {
  try {
    return asNumber(evaluate(expression, values))
  } catch {
    return undefined
  }
}

function linearCoefficients(
  equation: string,
  variables: readonly string[],
): { coeffs: number[]; rhs: number } | undefined {
  const sides = splitEquation(equation)
  if (!sides) return undefined
  const origin: Record<string, number> = {}
  for (const variable of variables) origin[variable] = 0
  const residualAtOrigin =
    (evaluateAt(sides.left, origin) ?? Number.NaN) - (evaluateAt(sides.right, origin) ?? Number.NaN)
  if (!Number.isFinite(residualAtOrigin)) return undefined

  const coeffs: number[] = []
  for (const variable of variables) {
    const point = { ...origin, [variable]: 1 }
    const left = evaluateAt(sides.left, point)
    const right = evaluateAt(sides.right, point)
    if (left === undefined || right === undefined) return undefined
    coeffs.push(left - right - residualAtOrigin)
  }

  const probe: Record<string, number> = {}
  for (const [index, variable] of variables.entries()) probe[variable] = index + 2
  const left = evaluateAt(sides.left, probe)
  const right = evaluateAt(sides.right, probe)
  if (left === undefined || right === undefined) return undefined
  let reconstructed = residualAtOrigin
  for (const [index, coeff] of coeffs.entries()) {
    reconstructed += coeff * (index + 2)
  }
  if (!closeEnough(left - right, reconstructed)) return undefined

  return { coeffs, rhs: -residualAtOrigin }
}

function parseClaimedSolution(
  claimed: string,
  variables: readonly string[],
): Record<string, number> | undefined {
  const trimmed = claimed.trim()
  const assignments = trimmed
    .split(/[;,]/)
    .map((piece) => piece.trim())
    .filter((piece) => piece.length > 0)

  if (assignments.length === variables.length && assignments.every((piece) => piece.includes('='))) {
    const values: Record<string, number> = {}
    for (const piece of assignments) {
      const equation = splitEquation(piece)
      if (!equation) return undefined
      const name = equation.left.trim()
      if (!variables.includes(name) || values[name] !== undefined) return undefined
      const number = asNumber(evaluate(equation.right))
      if (number === undefined) return undefined
      values[name] = number
    }
    if (variables.every((variable) => values[variable] !== undefined)) return values
    return undefined
  }

  const matrix = parseMatrix(trimmed.startsWith('[') ? trimmed : `[${trimmed}]`)
  if (!matrix) return undefined
  const flat = matrix.length === 1 ? matrix[0] : matrix.map((row) => row[0])
  if (!flat || flat.length !== variables.length) return undefined
  const values: Record<string, number> = {}
  for (const [index, variable] of variables.entries()) {
    const number = flat[index]
    if (number === undefined) return undefined
    values[variable] = number
  }
  return values
}

function flattenSolution(value: unknown): number[] | undefined {
  const plain = toArray(value)
  if (!Array.isArray(plain)) return undefined
  const numbers: number[] = []
  for (const entry of plain) {
    const cell = Array.isArray(toArray(entry)) ? toArray(entry) : entry
    if (Array.isArray(cell)) {
      if (cell.length !== 1) return undefined
      const number = asNumber(cell[0])
      if (number === undefined) return undefined
      numbers.push(number)
      continue
    }
    const number = asNumber(cell)
    if (number === undefined) return undefined
    numbers.push(number)
  }
  return numbers
}

function solveSystem(equations: readonly string[], variables: readonly string[]): number[] | undefined {
  if (equations.length !== 2 || variables.length !== 2) return undefined
  const rows: number[][] = []
  const rhs: number[] = []
  for (const equation of equations) {
    const form = linearCoefficients(equation, variables)
    if (!form) return undefined
    rows.push(form.coeffs)
    rhs.push(form.rhs)
  }
  try {
    return flattenSolution(lusolve(rows, rhs) as MathCollection)
  } catch {
    return undefined
  }
}

function solutionMatches(
  equations: readonly string[],
  variables: readonly string[],
  claimed: Record<string, number>,
): boolean {
  for (const equation of equations) {
    const sides = splitEquation(equation)
    if (!sides) return false
    const left = evaluateAt(sides.left, claimed)
    const right = evaluateAt(sides.right, claimed)
    if (left === undefined || right === undefined || !closeEnough(left, right)) return false
  }
  const solved = solveSystem(equations, variables)
  if (!solved) return false
  return variables.every((variable, index) => {
    const expected = solved[index]
    const actual = claimed[variable]
    return expected !== undefined && actual !== undefined && closeEnough(expected, actual)
  })
}

/**
 * Check a claimed matrix sum. Both inputs and the claimed result are matrix
 * strings such as `[[1, 2], [3, 4]]`. The check uses math.js `add` and stays
 * synchronous and local.
 */
export function checkMatrixAddition(left: string, right: string, claimed: string): CheckResult {
  if (!readable(left) || !readable(right) || !readable(claimed)) {
    return fail(`Could not read that matrix sum. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  const leftMatrix = parseMatrix(left)
  const rightMatrix = parseMatrix(right)
  const claimedMatrix = parseMatrix(claimed)
  if (!leftMatrix || !rightMatrix || !claimedMatrix) {
    return fail(`Could not read that matrix sum. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  if (!sameSize(leftMatrix, rightMatrix)) return fail(DIMENSION_ADD, 'algebra')
  const expected = applyMatrixOp('add', leftMatrix, rightMatrix)
  if (!expected) return fail(DIMENSION_ADD, 'algebra')
  if (!sameSize(expected, claimedMatrix) || !matricesMatch(expected, claimedMatrix)) {
    return fail(BROKEN_ADD, 'algebra')
  }
  return pass()
}

/**
 * Check a claimed matrix product. The check uses math.js `multiply` and flags
 * both a size mismatch and a wrong entry.
 */
export function checkMatrixMultiplication(left: string, right: string, claimed: string): CheckResult {
  if (!readable(left) || !readable(right) || !readable(claimed)) {
    return fail(`Could not read that matrix product. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  const leftMatrix = parseMatrix(left)
  const rightMatrix = parseMatrix(right)
  const claimedMatrix = parseMatrix(claimed)
  if (!leftMatrix || !rightMatrix || !claimedMatrix) {
    return fail(`Could not read that matrix product. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  const leftWidth = leftMatrix[0]?.length ?? 0
  if (leftWidth !== rightMatrix.length) return fail(DIMENSION_MULTIPLY, 'algebra')
  const expected = applyMatrixOp('multiply', leftMatrix, rightMatrix)
  if (!expected) return fail(DIMENSION_MULTIPLY, 'algebra')
  if (!sameSize(expected, claimedMatrix) || !matricesMatch(expected, claimedMatrix)) {
    return fail(BROKEN_MULTIPLY, 'algebra')
  }
  return pass()
}

/**
 * Check a claimed solution of a 2 by 2 linear system. The two equations are
 * separated by `;`. The unique solution is computed with math.js `lusolve`,
 * then the claimed values are substituted back into both equations.
 */
export function checkLinearSystem(system: string, claimed: string): CheckResult {
  if (!readable(system) || !readable(claimed)) {
    return fail(`Could not read that linear system. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  const equations = splitSystem(system)
  if (!equations) {
    return fail(`Could not read that linear system. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  const variables = variablesIn(equations.join(' '))
  if (variables.length !== 2) {
    return fail(`Could not read that linear system. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  const values = parseClaimedSolution(claimed, variables)
  if (!values) {
    return fail(`Could not read that solution. ${SYNTAX_MESSAGE}`, 'syntax')
  }
  return solutionMatches(equations, variables, values) ? pass() : fail(BROKEN_SYSTEM, 'algebra')
}

function checkMatrixEquation(line: string): CheckResult | undefined {
  const equation = splitEquation(line)
  if (!equation) return undefined
  const call = parseMatrixCall(equation.left)
  if (!call) return undefined
  return call.op === 'add'
    ? checkMatrixAddition(call.left, call.right, equation.right)
    : checkMatrixMultiplication(call.left, call.right, equation.right)
}

function resultSide(line: string): string {
  return splitEquation(line)?.right ?? line.trim()
}

/**
 * Check one linear-algebra line, or a pair of consecutive lines. A single line
 * such as `[[1, 2], [3, 4]] + [[0, 1], [1, 0]] = [[1, 3], [4, 4]]` is accepted
 * or flagged on its own. Two lines are accepted when the first is a 2 by 2
 * system and the second is its solution, or when the second line restates a
 * correct matrix result.
 */
export function checkLinearStep(previous: string, next?: string): CheckResult {
  const first = previous.trim()
  if (!readable(first)) {
    return fail(`Could not read the earlier line. ${SYNTAX_MESSAGE}`, 'syntax')
  }

  if (next === undefined) {
    const matrixCheck = checkMatrixEquation(first)
    if (matrixCheck) return matrixCheck
    const equations = splitSystem(first)
    if (equations) {
      return fail(`Could not read that linear system. ${SYNTAX_MESSAGE}`, 'syntax')
    }
    return fail(`Could not read that linear algebra line. ${SYNTAX_MESSAGE}`, 'syntax')
  }

  const second = next.trim()
  if (!readable(second)) {
    return fail(`Could not read the new line. ${SYNTAX_MESSAGE}`, 'syntax')
  }

  const firstMatrix = checkMatrixEquation(first)
  const secondMatrix = checkMatrixEquation(second)
  if (firstMatrix && !firstMatrix.ok) return firstMatrix
  if (secondMatrix && !secondMatrix.ok) return secondMatrix

  if (firstMatrix?.ok) {
    const previousResult = parseMatrix(resultSide(first))
    const nextMatrix = parseMatrix(resultSide(second)) ?? parseMatrix(second)
    if (previousResult && nextMatrix && matricesMatch(previousResult, nextMatrix)) return pass()
    if (secondMatrix?.ok) {
      const nextResult = parseMatrix(resultSide(second))
      if (previousResult && nextResult && matricesMatch(previousResult, nextResult)) return pass()
    }
    return fail(BROKEN_STEP, 'algebra')
  }

  if (splitSystem(first)) {
    return checkLinearSystem(first, second)
  }

  const firstCall = parseMatrixCall(first)
  if (firstCall) {
    const claimed = resultSide(second)
    return firstCall.op === 'add'
      ? checkMatrixAddition(firstCall.left, firstCall.right, claimed)
      : checkMatrixMultiplication(firstCall.left, firstCall.right, claimed)
  }

  return fail(BROKEN_STEP, 'algebra')
}
