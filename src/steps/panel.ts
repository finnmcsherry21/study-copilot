import { judgeStep } from './judge'
import type { LineChecker, StepVerdict } from './types'

export interface StepPanel {
  element: HTMLElement
  setLines: (previous: string, next: string) => void
  check: () => StepVerdict
}

/**
 * A typed-entry panel. The caller passes the checker, so this file does not
 * import it. Drop the element into any container; it does not touch the ink page.
 */
export function createStepPanel(checker: LineChecker): StepPanel {
  const element = document.createElement('section')
  element.className = 'step-panel'

  const heading = document.createElement('h2')
  heading.textContent = 'Check a step'
  heading.className = 'step-heading'

  const previousLabel = document.createElement('label')
  previousLabel.className = 'step-label'
  previousLabel.textContent = 'Previous line'
  const previous = document.createElement('textarea')
  previous.className = 'step-input'
  previous.rows = 2
  previous.placeholder = '2(x - 3) = 4'
  previous.setAttribute('aria-label', 'Previous line')
  previousLabel.append(previous)

  const nextLabel = document.createElement('label')
  nextLabel.className = 'step-label'
  nextLabel.textContent = 'New line'
  const next = document.createElement('textarea')
  next.className = 'step-input'
  next.rows = 2
  next.placeholder = '2x - 6 = 4'
  next.setAttribute('aria-label', 'New line')
  nextLabel.append(next)

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'step-check'
  button.textContent = 'Check step'

  const result = document.createElement('p')
  result.className = 'step-verdict'
  result.setAttribute('role', 'status')

  function show(verdict: StepVerdict): void {
    result.textContent = `${verdict.headline}. ${verdict.detail}`
    result.dataset.ok = verdict.ok ? 'true' : 'false'
  }

  function check(): StepVerdict {
    const verdict = judgeStep(previous.value, next.value, checker)
    show(verdict)
    return verdict
  }

  button.addEventListener('click', () => {
    check()
  })

  element.append(heading, previousLabel, nextLabel, button, result)

  return {
    element,
    setLines(prior: string, current: string) {
      previous.value = prior
      next.value = current
    },
    check,
  }
}
