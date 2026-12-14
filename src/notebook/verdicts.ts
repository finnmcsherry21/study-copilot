import { checkAlgebraStep, checkUnits } from '../checker'
import { judgeStep, type LineChecker, type StepVerdict } from '../steps'

export const lineChecker: LineChecker = {
  checkAlgebra: (previous, next) => checkAlgebraStep(previous, next),
  checkUnits: (expression) => checkUnits(expression),
}

export function verdictFor(previous: string, next: string): StepVerdict {
  return judgeStep(previous, next, lineChecker)
}
