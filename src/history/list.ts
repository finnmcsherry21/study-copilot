export interface HistoryProblem {
  id: string
  title: string
  updatedAt: string
}

export interface HistoryItem {
  id: string
  title: string
}

/** Newest saved problem first. An empty list stays empty. */
export function listHistory(problems: readonly HistoryProblem[]): HistoryItem[] {
  return [...problems]
    .sort((left, right) => {
      if (left.updatedAt === right.updatedAt) return 0
      return left.updatedAt < right.updatedAt ? 1 : -1
    })
    .map((problem) => ({ id: problem.id, title: problem.title }))
}
