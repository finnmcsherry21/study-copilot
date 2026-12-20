export { createOnDeviceRecognitionEngine } from './on-device-engine'
export { latexToCheckerText } from './checker-text'
export { recognizeMathLine } from './recognize'
export {
  ALREADY_NEAT_DISTANCE,
  BALANCED_GLYPH_CONFIDENCE,
  BALANCED_GLYPH_MARGIN,
  GLYPH_CONFIDENCE_MARGIN,
  HIGH_GLYPH_CONFIDENCE,
  boundsOfStrokes,
  classifyGlyph,
  classifyGlyphGroups,
  groupGlyphStrokes,
} from './classify-glyph'
export { NEATEN_GLYPHS, isNeatenGlyph, templateStrokes } from './glyph-templates'
export { neatGlyphInk } from './neat-glyph'
export type { InkPoint, InkStroke, NotRecognized, RecognizedMath, RecognitionEngine, RecognitionOutcome } from './types'
export type {
  ClassifiedGlyph,
  GlyphBounds,
  GlyphClassification,
  GlyphClassifyOptions,
  GlyphInkStroke,
  UnclassifiedGlyph,
} from './classify-glyph'
export type { GlyphPoint, GlyphStrokePoints, NeatenGlyph } from './glyph-templates'
export type { NeatInkPoint, NeatInkStroke } from './neat-glyph'
