import type { PageMarkInput, PageSnapshot } from './types.ts'

const EMPTY_PAGE_PROMPT =
  'The page is empty. There are no lines, units note, or text marks.'

function cleanText(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim()
}

function markText(mark: PageMarkInput): string {
  if (typeof mark === 'string') return cleanText(mark)
  return cleanText(mark.text) || cleanText(mark.label)
}

function keptLines(lines: readonly string[] | undefined): string[] {
  if (!lines) return []
  return lines.map((line) => cleanText(line)).filter((line) => line.length > 0)
}

function keptMarks(marks: readonly PageMarkInput[] | undefined): string[] {
  if (!marks) return []
  return marks.map((mark) => markText(mark)).filter((text) => text.length > 0)
}

/**
 * Turn the lines, optional units note, and text marks on the page into one
 * prompt the tutor model can read. This folder does not call the model.
 */
export function formatPagePrompt(page: PageSnapshot = {}): string {
  const lines = keptLines(page.lines)
  const unitsNote = cleanText(page.unitsNote)
  const marks = keptMarks(page.marks)

  if (lines.length === 0 && unitsNote.length === 0 && marks.length === 0) {
    return EMPTY_PAGE_PROMPT
  }

  const sections: string[] = ['Page context for the tutor.']

  if (lines.length > 0) {
    sections.push(['Lines on the page:', ...lines.map((line, index) => `${index + 1}. ${line}`)].join('\n'))
  }

  if (unitsNote.length > 0) {
    sections.push(`Units note:\n${unitsNote}`)
  }

  if (marks.length > 0) {
    sections.push(['Text marks:', ...marks.map((text) => `- ${text}`)].join('\n'))
  }

  return sections.join('\n\n')
}

export { EMPTY_PAGE_PROMPT }
