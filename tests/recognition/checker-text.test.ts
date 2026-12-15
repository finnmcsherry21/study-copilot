import { describe, expect, it } from 'vitest'
import { latexToCheckerText } from '../../src/recognition'

describe('latexToCheckerText', () => {
  it('keeps simple handwritten algebra readable by the local checker', () => {
    expect(latexToCheckerText('2 x - 6 = 4')).toBe('2 x - 6 = 4')
  })

  it('normalizes common fraction and multiplication notation', () => {
    expect(latexToCheckerText(String.raw`\frac{1}{2}x \times 4 = 2x`)).toBe('(1)/(2)x * 4 = 2x')
  })
})
