const taskIdPattern = /\bSC-\d+\b/g

export interface PullRequestReservation {
  number: number
  title: string
  body: string | null
}

export function taskIdsIn(text: string): string[] {
  return [...new Set(text.match(taskIdPattern) ?? [])]
}

export function duplicateTaskIds(
  current: PullRequestReservation,
  openPullRequests: readonly PullRequestReservation[],
): string[] {
  const currentIds = new Set(taskIdsIn(`${current.title}\n${current.body ?? ''}`))
  const duplicates = new Set<string>()

  for (const pullRequest of openPullRequests) {
    if (pullRequest.number === current.number) continue
    for (const taskId of taskIdsIn(`${pullRequest.title}\n${pullRequest.body ?? ''}`)) {
      if (currentIds.has(taskId)) duplicates.add(taskId)
    }
  }

  return [...duplicates].sort()
}
