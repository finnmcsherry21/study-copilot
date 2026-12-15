export interface QueueTask {
  id: string
  status: string
  owner: string
  description: string
  files: string[]
  priority: string
  points: number | null
  type: string
  depends: string[]
}

export interface ScopeCheck {
  ok: boolean
  errors: string[]
}

const SHARED_PATHS = new Set(['WORK_QUEUE.md', 'DESIGN_QUESTIONS.md', 'MESSAGES.md'])
const ALWAYS_ALLOWED = new Set(['DESIGN_QUESTIONS.md', 'MESSAGES.md'])
const ACTIVE_STATUSES = new Set(['queued', 'in-progress', 'open', 'claimed'])

export function extractTaskIds(text: string): string[] {
  const ids: string[] = []
  const seen = new Set<string>()
  for (const match of text.matchAll(/SC-\d+/g)) {
    const id = match[0]
    if (!id || seen.has(id)) continue
    seen.add(id)
    ids.push(id)
  }
  return ids
}

export function parseQueue(markdown: string): QueueTask[] {
  const tasks: QueueTask[] = []
  for (const chunk of markdown.split(/^### /m).slice(1)) {
    const id = chunk.match(/^(SC-\d+)\b/)?.[1]
    if (!id) continue
    const status = chunk.match(/^- Status:\s*(\S+)/m)?.[1] ?? ''
    const owner = chunk.match(/^- Owner:\s*(.+)$/m)?.[1]?.trim() ?? ''
    const description = chunk.match(/^- Description:\s*(.+)$/m)?.[1]?.trim() ?? ''
    const filesLine = chunk.match(/^- Files in scope:\s*(.+)$/m)?.[1] ?? ''
    const files = [...filesLine.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? '')
    const pointsMatch = chunk.match(/^- Points:\s*(\d+)\s*$/m)
    const dependsLine = chunk.match(/^- Depends:\s*(.+)$/m)?.[1] ?? ''
    tasks.push({
      id,
      status,
      owner,
      description,
      files: files.filter((file) => file.length > 0),
      priority: chunk.match(/^- Priority:\s*(P[0-3])\s*$/m)?.[1] ?? '',
      points: pointsMatch?.[1] ? Number(pointsMatch[1]) : null,
      type: chunk.match(/^- Type:\s*(ui|math|persistence|docs|infra|voice)\s*$/m)?.[1] ?? '',
      depends: [...dependsLine.matchAll(/SC-\d+/g)].map((match) => match[0] ?? '').filter((id) => id.length > 0),
    })
  }
  return tasks
}

export function isSupportedPattern(pattern: string): boolean {
  if (pattern.endsWith('/**')) {
    const prefix = pattern.slice(0, -3)
    return prefix.length > 0 && !prefix.includes('*')
  }
  return !pattern.includes('*')
}

export function matchPattern(file: string, pattern: string): boolean {
  if (!isSupportedPattern(pattern)) return false
  if (pattern.endsWith('/**')) {
    const prefix = pattern.slice(0, -3)
    return file === prefix || file.startsWith(`${prefix}/`)
  }
  return file === pattern
}

export function patternsOverlap(left: string, right: string): boolean {
  if (left === right) return true
  const leftDir = left.endsWith('/**') ? left.slice(0, -3) : undefined
  const rightDir = right.endsWith('/**') ? right.slice(0, -3) : undefined
  if (leftDir && rightDir) {
    return (
      leftDir === rightDir ||
      leftDir.startsWith(`${rightDir}/`) ||
      rightDir.startsWith(`${leftDir}/`)
    )
  }
  if (leftDir) return right === leftDir || right.startsWith(`${leftDir}/`)
  if (rightDir) return left === rightDir || left.startsWith(`${rightDir}/`)
  return false
}

export function findScopeOverlaps(tasks: readonly QueueTask[]): string[] {
  const active = tasks.filter((task) => ACTIVE_STATUSES.has(task.status))
  const problems: string[] = []
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const first = active[i]
      const second = active[j]
      if (!first || !second) continue
      for (const left of first.files) {
        for (const right of second.files) {
          if (left === right && SHARED_PATHS.has(left)) continue
          if (patternsOverlap(left, right)) {
            problems.push(`${first.id} and ${second.id} both include \`${left}\` and \`${right}\``)
          }
        }
      }
    }
  }
  return problems
}

export function isRollbackRequest(headRef: string, title: string): boolean {
  return headRef.startsWith('rollback/') || /^Rollback\b/i.test(title.trim())
}

export function commitsOnlyRevert(subjects: readonly string[]): boolean {
  return subjects.length > 0 && subjects.every((subject) => /^Revert\b/.test(subject))
}

export function checkScope(input: {
  title: string
  body: string
  files: readonly string[]
  queue: string
  headRef?: string
  commitSubjects?: readonly string[]
}): ScopeCheck {
  if (isRollbackRequest(input.headRef ?? '', input.title)) {
    if (!commitsOnlyRevert(input.commitSubjects ?? [])) {
      return {
        ok: false,
        errors: ['A rollback pull request may only contain revert commits.'],
      }
    }
    return { ok: true, errors: [] }
  }

  const ids = extractTaskIds(`${input.title}\n${input.body}`)
  if (ids.length === 0) {
    return {
      ok: false,
      errors: [
        'Pull request title or body must include a work-queue ID from WORK_QUEUE.md, such as SC-001.',
      ],
    }
  }

  const tasks = parseQueue(input.queue)
  const byId = new Map(tasks.map((task) => [task.id, task]))
  const errors: string[] = []
  const patterns: string[] = []
  for (const id of ids) {
    const task = byId.get(id)
    if (!task) {
      errors.push(`${id} is not a task in WORK_QUEUE.md.`)
      continue
    }
    patterns.push(...task.files)
  }
  if (errors.length > 0) return { ok: false, errors }

  for (const file of input.files) {
    if (ALWAYS_ALLOWED.has(file)) continue
    if (patterns.some((pattern) => matchPattern(file, pattern))) continue
    errors.push(
      `${file} is outside the files in scope for ${ids.join(', ')}. Add it to that task, or claim a task that already lists it.`,
    )
  }
  return { ok: errors.length === 0, errors }
}
