export interface CircleMark {
  id: string
  kind: 'circle'
  x: number
  y: number
  radius: number
  label?: string
}

export interface TextMark {
  id: string
  kind: 'text'
  x: number
  y: number
  text: string
}

export type Mark = CircleMark | TextMark

export type NewCircleMark = Omit<CircleMark, 'id'>
export type NewTextMark = Omit<TextMark, 'id'>
export type NewMark = NewCircleMark | NewTextMark

export interface AnnotationLayer {
  add(mark: NewMark): Mark
  list(): readonly Mark[]
  clear(): void
}
