import { describe, expect, it } from 'vitest'
import { duplicateTaskIds, taskIdsIn } from '../../scripts/task-reservation.ts'

describe('task reservations', () => {
  it('finds each task ID once', () => {
    expect(taskIdsIn('SC-001 links to SC-002 and SC-001')).toEqual(['SC-001', 'SC-002'])
  })

  it('finds a task reserved by another open pull request', () => {
    const duplicates = duplicateTaskIds(
      { number: 20, title: 'SC-003 browser speech', body: '' },
      [
        { number: 19, title: 'Draft: SC-003 speech adapter', body: null },
        { number: 18, title: 'SC-004 settings', body: null },
      ],
    )

    expect(duplicates).toEqual(['SC-003'])
  })

  it('does not conflict with itself', () => {
    const pullRequest = { number: 20, title: 'SC-003 browser speech', body: '' }
    expect(duplicateTaskIds(pullRequest, [pullRequest])).toEqual([])
  })
})
