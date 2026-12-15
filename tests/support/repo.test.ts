import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..')

describe('repo guideposts', () => {
  it('keeps the elevator pitch verbatim in the README', () => {
    const readme = readFileSync(join(root, 'README.md'), 'utf8')
    const phrases = [
      'ELEVATOR PITCH: AI Study Copilot for Handwritten Notes',
      'the moment you drop a minus sign, botch a multiplication, or write the wrong subscript',
      'hey, what\'s my next step?',
      'free core checking, paid for voice agent, quiz generation, and personal-notes retrieval',
    ]
    for (const phrase of phrases) {
      expect(readme).toContain(phrase)
    }
  })

  it('keeps a module README with a boundary section', () => {
    for (const name of ['shell', 'annotations', 'voice', 'settings', 'api', 'checker', 'storage', 'render', 'plot', 'math-engine']) {
      const readme = readFileSync(join(root, 'src', name, 'README.md'), 'utf8')
      expect(readme).toContain('## Must not touch')
      expect(readme).toContain('## Public interface')
    }
    expect(readFileSync(join(root, 'tests', 'README.md'), 'utf8')).toContain('## Must not touch')
  })

  it('points agents at AGENTS.md first', () => {
    const agents = readFileSync(join(root, 'AGENTS.md'), 'utf8')
    expect(agents).toContain('Read this file first')
    expect(agents).toContain('Files in scope')
    expect(readFileSync(join(root, 'CLAUDE.md'), 'utf8')).toContain('AGENTS.md')
    expect(readFileSync(join(root, 'README.md'), 'utf8')).toContain('AGENTS.md')
    expect(readFileSync(join(root, 'AGENT_GUIDE.md'), 'utf8')).toContain('AGENTS.md')
    const workflow = readFileSync(join(root, 'docs', 'WORKFLOW.md'), 'utf8')
    expect(workflow).toContain('WORK_QUEUE.md')
    expect(workflow).toContain('DECISIONS.md')
    expect(workflow).toContain('Squash and merge')
  })
})
