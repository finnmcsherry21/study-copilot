import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkScope,
  findScopeOverlaps,
  isSupportedPattern,
  parseQueue,
} from '../../scripts/work-queue-scope.ts'

const root = join(import.meta.dirname, '..', '..')
const queue = readFileSync(join(root, 'WORK_QUEUE.md'), 'utf8')

describe('work queue scope', () => {
  it('gives every task a supported file list and keeps active tasks apart', () => {
    const tasks = parseQueue(queue)
    expect(tasks.map((task) => task.id)).toContain('SC-001')
    for (const task of tasks) {
      expect(task.description.length).toBeGreaterThan(0)
      expect(task.files).toContain('WORK_QUEUE.md')
      for (const pattern of task.files) {
        expect(isSupportedPattern(pattern)).toBe(true)
      }
      expect(task.owner.length).toBeGreaterThan(0)
      if (task.status === 'in-progress') expect(task.owner).not.toBe('unassigned')
    }
    expect(findScopeOverlaps(tasks)).toEqual([])
    const byId = new Map(tasks.map((task) => [task.id, task]))
    expect(byId.get('SC-001')).toMatchObject({ owner: 'codex', status: 'done' })
    expect(byId.get('SC-006')).toMatchObject({ owner: 'bob', status: 'done' })
    expect(byId.get('SC-009')).toMatchObject({ owner: 'codex', status: 'done' })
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

  it('lets any task pull request append a message or a design question', () => {
    const result = checkScope({
      title: 'SC-002: paint marks',
      body: '',
      files: ['DESIGN_QUESTIONS.md', 'MESSAGES.md'],
      queue,
    })
    expect(result).toEqual({ ok: true, errors: [] })
  })

  it('accepts files from every task id named on the pull request', () => {
    const result = checkScope({
      title: 'SC-002 and SC-003',
      body: '',
      files: ['src/annotations/layer.ts', 'src/voice/agent.ts'],
      queue,
    })
    expect(result).toEqual({ ok: true, errors: [] })
  })

  it('allows a rollback branch that only reverts', () => {
    const result = checkScope({
      title: 'Revert the last merge',
      body: '',
      files: ['src/main.ts'],
      queue,
      headRef: 'rollback/1734220000',
      commitSubjects: ['Revert "SC-039 blank canvas"'],
    })
    expect(result).toEqual({ ok: true, errors: [] })
  })

  it('rejects a Rollback title that is not only revert commits', () => {
    const result = checkScope({
      title: 'Rollback the page',
      body: '',
      files: ['src/main.ts'],
      queue,
      headRef: 'bob/not-a-revert',
      commitSubjects: ['Add a feature'],
    })
    expect(result.ok).toBe(false)
    expect(result.errors[0]).toContain('revert')
  })

  it('treats the queue and design questions as shared files', () => {
    const sample = `
### SC-100 — Left

- Owner: bob
- Status: in-progress
- Description: Left task.
- Files in scope: \`WORK_QUEUE.md\`, \`DESIGN_QUESTIONS.md\`

### SC-101 — Right

- Owner: unassigned
- Status: queued
- Description: Right task.
- Files in scope: \`WORK_QUEUE.md\`, \`DESIGN_QUESTIONS.md\`
`
    expect(findScopeOverlaps(parseQueue(sample))).toEqual([])
  })

  it('still rejects two active tasks that list the same source file', () => {
    const sample = `
### SC-100 — Left

- Owner: bob
- Status: in-progress
- Description: Left task.
- Files in scope: \`src/steps/**\`, \`WORK_QUEUE.md\`

### SC-101 — Right

- Owner: codex
- Status: queued
- Description: Right task.
- Files in scope: \`src/steps/entry.ts\`, \`WORK_QUEUE.md\`
`
    expect(findScopeOverlaps(parseQueue(sample))).toEqual([
      'SC-100 and SC-101 both include `src/steps/**` and `src/steps/entry.ts`',
    ])
  })

  it('keeps a design-question page with the shared fields', () => {
    const page = readFileSync(join(root, 'DESIGN_QUESTIONS.md'), 'utf8')
    expect(page).toContain('Asked-by')
    expect(page).toContain('Date')
    expect(page).toContain('Question')
    expect(page).toContain('Status')
    expect(page).toContain('Do not wait')
  })
})
