import { describe, expect, it } from 'vitest'
import { renderMathHtml } from '../../src/render'

describe('math rendering', () => {
  it('turns a sample integral into KaTeX HTML', () => {
    const html = renderMathHtml(String.raw`\int_0^1 x^{2}\,dx`)
    expect(html).toContain('katex')
    expect(html).toContain('∫')
  })
})
