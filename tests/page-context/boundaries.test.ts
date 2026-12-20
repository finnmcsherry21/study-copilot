import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..', 'src', 'page-context')

function sourceFiles(): string[] {
  return readdirSync(root)
    .filter((name) => name.endsWith('.ts'))
    .map((name) => join(root, name))
}

describe('page-context module walls', () => {
  it('does not import the shell, the model client, or annotations', () => {
    const problems: string[] = []
    for (const file of sourceFiles()) {
      const source = readFileSync(file, 'utf8')
      if (
        source.includes('../shell') ||
        source.includes('../api') ||
        source.includes('../annotations') ||
        source.includes('src/shell') ||
        source.includes('src/api') ||
        source.includes('src/annotations')
      ) {
        problems.push(file)
      }
    }
    expect(problems).toEqual([])
  })

  it('does not call the network or the model', () => {
    for (const file of sourceFiles()) {
      const source = readFileSync(file, 'utf8')
      expect(source).not.toContain('fetch(')
      expect(source).not.toContain('XMLHttpRequest')
      expect(source).not.toContain('complete(')
    }
  })

  it('lets tests import only this module', () => {
    const testDir = join(import.meta.dirname)
    for (const name of readdirSync(testDir).filter((file) => file.endsWith('.ts'))) {
      const source = readFileSync(join(testDir, name), 'utf8')
      for (const line of source.split('\n')) {
        const match = line.match(/\bfrom\s+['"]([^'"]+)['"]/)
        const specifier = match?.[1]
        if (!specifier) continue
        const allowed =
          specifier === 'vitest' ||
          specifier.startsWith('node:') ||
          specifier === '../../src/page-context' ||
          specifier === '../../src/page-context/index'
        expect(allowed, `${name} imports ${specifier}`).toBe(true)
      }
    }
  })
})
