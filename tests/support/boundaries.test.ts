import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..')
const modules = [
  'shell',
  'annotations',
  'voice',
  'settings',
  'api',
  'checker',
  'recognition',
  'storage',
  'render',
  'segment',
  'plot',
  'math-engine',
]

function listTypeScriptFiles(directory: string): string[] {
  return readdirSync(directory)
    .filter((name) => name.endsWith('.ts'))
    .map((name) => join(directory, name))
}

function specifiers(source: string): string[] {
  const found: string[] = []
  for (const line of source.split('\n')) {
    const trimmed = line.trim()
    const fromMatch = trimmed.match(/\bfrom\s+['"]([^'"]+)['"]/)
    if (fromMatch?.[1]) {
      found.push(fromMatch[1])
      continue
    }
    const sideEffect = trimmed.match(/^import\s+['"]([^'"]+)['"]/)
    if (sideEffect?.[1]) found.push(sideEffect[1])
    for (const dynamic of trimmed.matchAll(/import\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      if (dynamic[1]) found.push(dynamic[1])
    }
  }
  return found
}

function allowedPackage(moduleName: string, specifier: string): boolean {
  if (moduleName === 'checker' && specifier === 'mathjs') return true
  if (moduleName === 'checker' && (specifier === '../math-engine' || specifier === '../math-engine/index')) {
    return true
  }
  if (moduleName === 'recognition' && specifier === 'ink-on/core') return true
  if (moduleName === 'shell' && specifier === 'perfect-freehand') return true
  if (moduleName === 'render' && (specifier === 'katex' || specifier.startsWith('katex/'))) return true
  if (moduleName === 'plot' && specifier === 'function-plot') return true
  if (moduleName === 'math-engine' && specifier === 'nerdamer') return true
  return false
}

function isInsideModule(specifier: string): boolean {
  return specifier.startsWith('./')
}

describe('module boundaries', () => {
  it('keeps each src module from importing its neighbors', () => {
    const problems: string[] = []
    for (const name of modules) {
      for (const file of listTypeScriptFiles(join(root, 'src', name))) {
        for (const specifier of specifiers(readFileSync(file, 'utf8'))) {
          if (isInsideModule(specifier) || allowedPackage(name, specifier)) continue
          problems.push(`${file} imports ${specifier}`)
        }
      }
    }
    expect(problems).toEqual([])
  })

  it('lets src/main.ts import only public module indexes', () => {
    const source = readFileSync(join(root, 'src', 'main.ts'), 'utf8')
    const allowed = modules.map((name) => `./${name}`)
    const imported = specifiers(source)
    expect(imported.length).toBeGreaterThan(0)
    for (const specifier of imported) {
      expect(allowed).toContain(specifier)
    }
  })

  it('lets each test folder import only its own module', () => {
    const problems: string[] = []
    for (const name of modules) {
      const directory = join(root, 'tests', name)
      for (const file of listTypeScriptFiles(directory)) {
        for (const specifier of specifiers(readFileSync(file, 'utf8'))) {
          const ownModule =
            specifier === `../../src/${name}` || specifier === `../../src/${name}/index`
          const calculusModule = name === 'checker' && specifier === '../../src/checker/calculus'
          const linearModule = name === 'checker' && specifier === '../../src/checker/linear'
          const allowed =
            specifier === 'vitest' ||
            specifier.startsWith('node:') ||
            ownModule ||
            calculusModule ||
            linearModule
          if (!allowed) problems.push(`${file} imports ${specifier}`)
        }
      }
    }
    expect(problems).toEqual([])
  })
})
