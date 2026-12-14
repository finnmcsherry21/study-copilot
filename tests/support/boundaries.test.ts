import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..')
const modules = ['shell', 'annotations', 'voice', 'settings', 'api', 'checker']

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
  }
  return found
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
          const allowedPackage = name === 'checker' && specifier === 'mathjs'
          if (isInsideModule(specifier) || allowedPackage) continue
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
          const allowed = specifier === 'vitest' || specifier.startsWith('node:') || ownModule
          if (!allowed) problems.push(`${file} imports ${specifier}`)
        }
      }
    }
    expect(problems).toEqual([])
  })
})
