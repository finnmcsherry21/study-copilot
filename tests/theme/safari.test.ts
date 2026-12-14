import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, '..', '..', 'src', 'theme', 'safari.css'), 'utf8')

function pixels(property: string): number {
  const match = css.match(new RegExp(`${property}:\\s*(\\d+)px`))
  return Number(match?.[1] ?? '0')
}

describe('iPad Safari theme', () => {
  it('uses a light page background, readable type, and thumb padding', () => {
    expect(css).toContain('background: #f7f4ee')
    expect(pixels('font-size')).toBeGreaterThanOrEqual(17)
    expect(pixels('padding')).toBeGreaterThanOrEqual(16)
  })
})
