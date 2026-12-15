/**
 * Converts the small LaTeX subset emitted by the on-device model into math.js
 * input. It is intentionally conservative: unreadable output stays text and
 * the deterministic checker can decline to flag it.
 */
export function latexToCheckerText(latex: string): string {
  let result = latex
    .trim()
    .replace(/\$/g, '')
    .replace(/\\left|\\right/g, '')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\,/g, '')
    .replace(/\\!/g, '')

  let previous = ''
  while (previous !== result) {
    previous = result
    result = result.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
  }

  return result
    .replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)')
    .replace(/\^\{([^{}]+)\}/g, '^($1)')
    .replace(/[{}]/g, '')
    .replace(/\\,/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
