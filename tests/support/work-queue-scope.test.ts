import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkScope,
  findScopeOverlaps,
  isSupportedPattern,
  parseQueue,
} from '../../scripts/work-queue-scope.ts'

const queue = readFileSync(join(import.meta.dirname, '..', '..', 'WORK_QUEUE.md'), 'utf8')

describe('work queue scope', () => {
  it('gives every task a supported file list and keeps active tasks apart', () => {
    const tasks = parseQueue(queue)
    expect(tasks.map((task) => task.id)).toContain('SC-001')
    for (const task of tasks) {
      expect(task.files).toContain('WORK_QUEUE.md')
      for (const pattern of task.files) {
        expect(isSupportedPattern(pattern)).toBe(true)
      }
    }
    expect(findScopeOverlaps(tasks)).toEqual([])
  })

  it('rejects a pull request that names no task', () => {
    const result = checkScope({
      title: 'Draw the ink',
      body: 'No queue id here.',
      files: ['src/shell/create-shell.ts'],
      queue,
    })
    expect(result.ok).toBe(false)
  })

  it('rejects a file outside the named task', () => {
    const result = checkScope({
      title: 'SC-002: paint marks',
      body: '',
      files: ['src/shell/create-shell.ts'],
      queue,
    })
    expect(result.ok).toBe(false)
    expect(result.errors[0]).toContain('src/shell/create-shell.ts')
  })

  it('accepts files inside the named task', () => {
    const result = checkScope({
      title: 'SC-001: draw ink',
      body: 'Updates the queue block.',
      files: ['src/shell/create-shell.ts', 'src/main.ts', 'WORK_QUEUE.md'],
      queue,
    })
    expect(result).toEqual({ ok: true, errors: [] })
  })
})
