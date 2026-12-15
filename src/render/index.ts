import katex from 'katex'
import 'katex/dist/katex.min.css'

export function renderMathHtml(tex: string): string {
  return katex.renderToString(tex, { throwOnError: false, displayMode: true })
}
