import { describe, expect, it } from 'vitest'
import { FLAG_COLOR, flagBadLine, flagBadLines, verdictFromCheck } from '../../src/flags'

const brokenLine = {
  x: 40,
  y: 80,
  width: 160,
  height: 36,
  check: { ok: false, issues: [{ kind: 'algebra' }] },
}

describe('flagBadLine', () => {
  it('returns one underline placed from a broken line\'s bounds', () => {
    const mark = flagBadLine(brokenLine)
    expect(mark).toEqual({
      kind: 'underline',
      x: 40,
      y: 80 + 36 + 3,
      width: 160,
      height: 2,
      color: FLAG_COLOR,
    })
  })

  it('returns one margin mark when that style is requested', () => {
    const mark = flagBadLine(brokenLine, { style: 'margin' })
    expect(mark).toEqual({
      kind: 'margin',
      x: 40 - 8 - 3,
      y: 80,
      width: 3,
      height: 36,
      color: FLAG_COLOR,
    })
  })

  it('returns no mark for an accepted line', () => {
    expect(flagBadLine({ ...brokenLine, check: { ok: true, issues: [] } })).toBeUndefined()
    expect(flagBadLine({ ...brokenLine, check: 'accepted' })).toBeUndefined()
  })

  it('returns no mark for an unreadable or unmarked line', () => {
    expect(
      flagBadLine({
        ...brokenLine,
        check: { ok: false, issues: [{ kind: 'syntax' }] },
      }),
    ).toBeUndefined()
    expect(flagBadLine({ ...brokenLine, check: 'unreadable' })).toBeUndefined()
    expect(flagBadLine({ x: 40, y: 80, width: 160, height: 36 })).toBeUndefined()
    expect(flagBadLine({ ...brokenLine, check: null })).toBeUndefined()
  })
})

describe('flagBadLines', () => {
  it('marks only the broken lines in a multi-line stack', () => {
    const marks = flagBadLines([
      { x: 30, y: 40, width: 140, height: 32, check: { ok: true, issues: [] } },
      {
        x: 30,
        y: 96,
        width: 150,
        height: 34,
        check: { ok: false, issues: [{ kind: 'algebra' }] },
      },
      {
        x: 28,
        y: 150,
        width: 120,
        height: 30,
        check: { ok: false, issues: [{ kind: 'syntax' }] },
      },
      { x: 32, y: 200, width: 110, height: 28 },
      {
        x: 32,
        y: 248,
        width: 170,
        height: 36,
        check: { ok: false, issues: [{ kind: 'units' }] },
      },
    ])

    expect(marks).toHaveLength(2)
    expect(marks[0]).toMatchObject({ kind: 'underline', x: 30, y: 96 + 34 + 3, width: 150 })
    expect(marks[1]).toMatchObject({ kind: 'underline', x: 32, y: 248 + 36 + 3, width: 170 })
  })

  it('returns no marks when every line is accepted or unreadable', () => {
    expect(
      flagBadLines([
        { x: 10, y: 10, width: 80, height: 20, check: { ok: true, issues: [] } },
        { x: 10, y: 50, width: 80, height: 20, check: { ok: false, issues: [{ kind: 'syntax' }] } },
      ]),
    ).toEqual([])
  })
})

describe('verdictFromCheck', () => {
  it('treats algebra and units failures as broken and syntax as unreadable', () => {
    expect(verdictFromCheck({ ok: true, issues: [] })).toBe('accepted')
    expect(verdictFromCheck({ ok: false, issues: [{ kind: 'algebra' }] })).toBe('broken')
    expect(verdictFromCheck({ ok: false, issues: [{ kind: 'units' }] })).toBe('broken')
    expect(verdictFromCheck({ ok: false, issues: [{ kind: 'syntax' }] })).toBe('unreadable')
    expect(verdictFromCheck(undefined)).toBe('unmarked')
  })
})
