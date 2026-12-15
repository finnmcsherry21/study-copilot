import type { InkStroke, RecognitionEngine } from './types'

// Vite serves this app under /study-copilot/ on GitHub Pages. A root-relative
// URL would fetch from /models instead of this app's bundled model files.
const modelRoot = `${import.meta.env.BASE_URL}models/comer`

/** Lazily loads the browser-only engine so ink paint and Node tests stay fast. */
export function createOnDeviceRecognitionEngine(): RecognitionEngine {
  let enginePromise: Promise<RecognitionEngine> | undefined

  const ensureEngine = () => {
    enginePromise ??= loadEngine()
    return enginePromise
  }

  return {
    warm() {
      return ensureEngine().then(() => undefined)
    },
    recognize(strokes) {
      return ensureEngine().then((engine) => engine.recognize(strokes))
    },
  }
}

async function loadEngine(): Promise<RecognitionEngine> {
  const { InferenceEngine, loadVocab, preprocessStrokes } = await import('ink-on/core')
  const vocab = await loadVocab(`${modelRoot}/vocab.json`)
  const engine = new InferenceEngine({
    encoderUrl: `${modelRoot}/encoder_int8.onnx`,
    decoderUrl: `${modelRoot}/decoder_int8.onnx`,
    beamWidth: 2,
    executionProvider: 'wasm',
  })
  await engine.init()

  return {
    async recognize(strokes: readonly InkStroke[]) {
      const startedAt = performance.now()
      const result = await engine.recognize(
        preprocessStrokes(
          strokes.map((stroke) => ({
            points: stroke.points.map(({ x, y }) => ({ x, y })),
            lineWidth: stroke.width ?? 3,
          })),
        ),
        vocab,
        'auto',
      )
      return { latex: result.latex, elapsedMs: Math.round(performance.now() - startedAt) }
    },
  }
}
