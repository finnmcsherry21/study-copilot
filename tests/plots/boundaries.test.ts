import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..', 'src', 'plots')

function sourceFiles(): string[] {
  return readdirSync(root)
    .filter((name) => name.endsWith('.ts'))
    .map((name) => join(root, name))
}

describe('plots module walls', () => {
  it('does not import the shell or the checker', () => {
    const problems: string[] = []
    for (const file of sourceFiles()) {
      const source = readFileSync(file, 'utf8')
      if (source.includes('../shell') || source.includes('../checker') || source.includes('src/shell') || source.includes('src/checker')) {
        problems.push(file)
      }
    }
    expect(problems).toEqual([])
  })

  it('uses function-plot for the line and no other chart library', () => {
    const render = readFileSync(join(root, 'render.ts'), 'utf8')
    expect(render).toContain("import('function-plot')")
    expect(render).not.toContain('chart.js')
    expect(render).not.toContain('plotly')
  })
})
