import { describe, expect, it } from 'vitest'
import { EMPTY_PAGE_PROMPT, formatPagePrompt } from '../../src/page-context'

describe('formatPagePrompt', () => {
  it('includes both lines, the mark text, and an optional units note', () => {
    const prompt = formatPagePrompt({
      lines: ['2x - 6 = 4', '2x = -2'],
      unitsNote: 'Work in newtons and meters.',
      marks: [{ text: 'Check the sign on line 2' }],
    })

    expect(prompt).toContain('2x - 6 = 4')
    expect(prompt).toContain('2x = -2')
    expect(prompt).toContain('Check the sign on line 2')
    expect(prompt).toContain('Work in newtons and meters.')
    expect(prompt).not.toBe(EMPTY_PAGE_PROMPT)
  })

  it('says the page is empty when there is nothing to read', () => {
    expect(formatPagePrompt()).toBe(EMPTY_PAGE_PROMPT)
    expect(formatPagePrompt({})).toBe(EMPTY_PAGE_PROMPT)
    expect(formatPagePrompt({ lines: [], marks: [] })).toBe(EMPTY_PAGE_PROMPT)
    expect(EMPTY_PAGE_PROMPT.toLowerCase()).toContain('page is empty')
  })

  it('treats blank lines, a blank units note, and empty marks as an empty page', () => {
    const prompt = formatPagePrompt({
      lines: ['  ', '\n'],
      unitsNote: '   ',
      marks: ['', { text: '  ' }, { label: '' }],
    })
    expect(prompt).toBe(EMPTY_PAGE_PROMPT)
  })

  it('keeps line order and still includes a mark when the units note is omitted', () => {
    const prompt = formatPagePrompt({
      lines: ['F = m a', 'a = F / m'],
      marks: ['circle around F'],
    })

    const first = prompt.indexOf('F = m a')
    const second = prompt.indexOf('a = F / m')
    expect(first).toBeGreaterThan(-1)
    expect(second).toBeGreaterThan(first)
    expect(prompt).toContain('circle around F')
    expect(prompt).not.toContain('Units note:')
  })

  it('reads mark text from a string, a text field, or a label', () => {
    const prompt = formatPagePrompt({
      marks: ['see units', { text: 'revisit line 1' }, { label: 'watch the subscript' }],
    })

    expect(prompt).toContain('see units')
    expect(prompt).toContain('revisit line 1')
    expect(prompt).toContain('watch the subscript')
    expect(prompt).not.toBe(EMPTY_PAGE_PROMPT)
  })

  it('includes a units note even when the page has no lines', () => {
    const prompt = formatPagePrompt({ unitsNote: 'SI units' })
    expect(prompt).toContain('SI units')
    expect(prompt).not.toBe(EMPTY_PAGE_PROMPT)
  })
})
