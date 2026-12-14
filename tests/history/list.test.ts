import { describe, expect, it } from 'vitest'
import { listHistory } from '../../src/history'

describe('problem history', () => {
  it('lists nothing when there are no problems', () => {
    expect(listHistory([])).toEqual([])
  })

  it('lists a mixed set newest first, with an id and a title', () => {
    const items = listHistory([
      { id: 'older', title: 'Statics', updatedAt: '2026-12-14T10:00:00.000Z' },
      { id: 'newer', title: 'Ohm', updatedAt: '2026-12-14T12:00:00.000Z' },
    ])
    expect(items).toEqual([
      { id: 'newer', title: 'Ohm' },
      { id: 'older', title: 'Statics' },
    ])
  })
})
