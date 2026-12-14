export interface KeyValueStore {
  get(key: string): string | null
  set(key: string, value: string): void
}

export interface SavedStep {
  previous: string
  next: string
  ok: boolean
  detail: string
}

export interface SavedProblem {
  id: string
  title: string
  updatedAt: string
  steps: SavedStep[]
}
