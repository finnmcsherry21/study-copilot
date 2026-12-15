import { readFileSync, writeFileSync } from 'node:fs'
import { parseQueue, type QueueTask } from './work-queue-scope.ts'

export interface PointsRow {
  id: string
  base: number
  priority: string
  weight: number
  total: number
  depends: string[]
}

const TYPES = new Set(['ui', 'math', 'persistence', 'docs', 'infra', 'voice'])
const AGENT_NAMES: Record<string, string> = {
  bob: 'Bob Da Builder',
  codex: 'Codex/ChatGPT',
}

export function weightFor(priority: string): number {
  if (priority === 'P0') return 3
  if (priority === 'P1') return 2
  if (priority === 'P2') return 1
  if (priority === 'P3') return 0.5
  throw new Error(`Unknown priority ${priority}`)
}

export function formatPoints(value: number): string {
  const halves = Math.round(value * 2)
  if (halves % 2 === 0) return String(halves / 2)
  return (halves / 2).toFixed(1)
}

function between(markdown: string, name: string): string {
  const start = `<!-- ${name}:start -->`
  const end = `<!-- ${name}:end -->`
  const from = markdown.indexOf(start)
  const to = markdown.indexOf(end)
  if (from < 0 || to < from) throw new Error(`RACE.md is missing ${start}`)
  return markdown.slice(from + start.length, to)
}

function replaceBlock(markdown: string, name: string, body: string): string {
  const start = `<!-- ${name}:start -->`
  const end = `<!-- ${name}:end -->`
  const pattern = new RegExp(`${start}[\\s\\S]*?${end}`)
  if (!pattern.test(markdown)) throw new Error(`RACE.md is missing ${start}`)
  return markdown.replace(pattern, `${start}\n${body.trim()}\n${end}`)
}

export function parsePointsTable(markdown: string): PointsRow[] {
  const rows: PointsRow[] = []
  for (const line of between(markdown, 'points').split('\n')) {
    if (!line.startsWith('| SC-')) continue
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim())
    const [id, base, priority, weight, total, depends] = cells
    if (!id || !base || !priority || !weight || !total) continue
    rows.push({
      id,
      base: Number(base),
      priority,
      weight: Number(weight),
      total: Number(total),
      depends: depends && depends !== '—' ? [...depends.matchAll(/SC-\d+/g)].map((match) => match[0]) : [],
    })
  }
  return rows
}

function sameIds(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false
  const sortedLeft = [...left].sort()
  const sortedRight = [...right].sort()
  return sortedLeft.every((id, index) => id === sortedRight[index])
}

function priorityRank(priority: string): number {
  if (priority === 'P0') return 0
  if (priority === 'P1') return 1
  if (priority === 'P2') return 2
  if (priority === 'P3') return 3
  return 9
}

export function raceProblems(queueMarkdown: string, raceMarkdown: string): string[] {
  const tasks = parseQueue(queueMarkdown)
  const rows = parsePointsTable(raceMarkdown)
  const problems: string[] = []
  const byId = new Map(tasks.map((task) => [task.id, task]))
  const seen = new Set<string>()

  for (const row of rows) {
    if (seen.has(row.id)) problems.push(`${row.id} is listed twice in the points table.`)
    seen.add(row.id)
    const task = byId.get(row.id)
    if (!task) {
      problems.push(`${row.id} is in the points table but not in WORK_QUEUE.md.`)
      continue
    }
    let weight: number
    try {
      weight = weightFor(row.priority)
    } catch {
      problems.push(`${row.id} has priority ${row.priority}, which is not P0, P1, P2, or P3.`)
      continue
    }
    if (row.weight !== weight) problems.push(`${row.id} weight should be ${formatPoints(weight)}.`)
    if (Math.round(row.total * 2) !== Math.round(row.base * weight * 2)) {
      problems.push(`${row.id} total should be ${formatPoints(row.base * weight)}.`)
    }
  }

  for (const task of tasks) {
    const row = rows.find((item) => item.id === task.id)
    if (!row) {
      problems.push(`${task.id} is missing from the points table.`)
      continue
    }
    if (task.status === 'queued' || task.status === 'in-progress') {
      if (task.points === null) problems.push(`${task.id} needs a Points line.`)
      if (!task.priority) problems.push(`${task.id} needs a Priority line.`)
      if (!TYPES.has(task.type)) problems.push(`${task.id} needs a Type of ui, math, persistence, docs, infra, or voice.`)
      if (task.points !== null && task.points !== row.base) {
        problems.push(`${task.id} Points line is ${task.points}, but the table says ${row.base}.`)
      }
      if (task.priority && task.priority !== row.priority) {
        problems.push(`${task.id} Priority line is ${task.priority}, but the table says ${row.priority}.`)
      }
      if (!sameIds(task.depends, row.depends)) {
        problems.push(`${task.id} dependencies do not match the points table.`)
      }
    } else if (task.points !== null && task.points !== row.base) {
      problems.push(`${task.id} Points line is ${task.points}, but the table says ${row.base}.`)
    } else if (task.priority && task.priority !== row.priority) {
      problems.push(`${task.id} Priority line is ${task.priority}, but the table says ${row.priority}.`)
    }
  }

  return problems
}

function agentLabel(owner: string): string {
  return `${AGENT_NAMES[owner] ?? owner} (${owner})`
}

export function renderScoreboard(tasks: readonly QueueTask[], rows: readonly PointsRow[]): string {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const totals = new Map<string, { halves: number; tasks: string[] }>()
  for (const task of tasks) {
    if (task.status !== 'done') continue
    const row = byId.get(task.id)
    if (!row) continue
    const bucket = totals.get(task.owner) ?? { halves: 0, tasks: [] }
    bucket.halves += Math.round(row.total * 2)
    bucket.tasks.push(task.id)
    totals.set(task.owner, bucket)
  }
  const ranked = [...totals.entries()].sort(
    (left, right) => right[1].halves - left[1].halves || left[0].localeCompare(right[0]),
  )
  const lines = [
    'Points count only after a task is merged and its status is done. Weight is P0 ×3, P1 ×2, P2 ×1, P3 ×0.5.',
    '',
    '| Place | Agent | Points | Done tasks |',
    '| --- | --- | --- | --- |',
  ]
  if (ranked.length === 0) lines.push('| — | — | 0 | — |')
  ranked.forEach(([owner, bucket], index) => {
    const done = [...bucket.tasks].sort().join(', ')
    lines.push(`| ${index + 1} | ${agentLabel(owner)} | ${formatPoints(bucket.halves / 2)} | ${done} |`)
  })
  return lines.join('\n')
}

export function renderPriorityIndex(tasks: readonly QueueTask[], rows: readonly PointsRow[]): string {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const status = new Map(tasks.map((task) => [task.id, task.status]))
  const open = tasks.filter((task) => task.status === 'queued' || task.status === 'in-progress')
  const sorted = open
    .map((task) => ({ task, row: byId.get(task.id) }))
    .filter((item): item is { task: QueueTask; row: PointsRow } => item.row !== undefined)
    .sort(
      (left, right) =>
        priorityRank(left.row.priority) - priorityRank(right.row.priority) ||
        right.row.total - left.row.total ||
        left.task.id.localeCompare(right.task.id),
    )
  const lines = [
    'Open tasks, highest priority first, then higher weighted points, then lower ID. `next` is the one to claim.',
    '',
    '| Next | Priority | Task | Total | Owner | Status | Depends | Ready |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ]
  let marked = false
  for (const { task, row } of sorted) {
    const ready = row.depends.every((id) => status.get(id) === 'done')
    const next = !marked && task.status === 'queued' && task.owner === 'unassigned' && ready
    if (next) marked = true
    const depends = row.depends.length > 0 ? row.depends.join(' ') : '—'
    lines.push(
      `| ${next ? 'yes' : ''} | ${row.priority} | ${task.id} | ${formatPoints(row.total)} | ${task.owner} | ${task.status} | ${depends} | ${ready ? 'yes' : 'no'} |`,
    )
  }
  return lines.join('\n')
}

export function syncRace(queueMarkdown: string, raceMarkdown: string): { markdown: string; problems: string[] } {
  const problems = raceProblems(queueMarkdown, raceMarkdown)
  const tasks = parseQueue(queueMarkdown)
  const rows = parsePointsTable(raceMarkdown)
  let markdown = replaceBlock(raceMarkdown, 'scoreboard', renderScoreboard(tasks, rows))
  markdown = replaceBlock(markdown, 'priority-index', renderPriorityIndex(tasks, rows))
  return { markdown, problems }
}

function main(): void {
  const check = process.argv.includes('--check')
  const print = process.argv.includes('--print')
  const queueMarkdown = readFileSync('WORK_QUEUE.md', 'utf8')
  const raceMarkdown = readFileSync('RACE.md', 'utf8')
  const { markdown, problems } = syncRace(queueMarkdown, raceMarkdown)
  if (problems.length > 0) {
    for (const problem of problems) console.error(problem)
    process.exit(1)
  }
  if (print) {
    console.log(between(markdown, 'scoreboard').trim())
    return
  }
  if (markdown !== raceMarkdown) {
    if (check) {
      console.error('RACE.md scoreboard is stale. Run npm run scoreboard.')
      process.exit(1)
    }
    writeFileSync('RACE.md', markdown)
  }
  if (check) console.log('RACE.md scoreboard matches the queue.')
}

const invokedDirectly = process.argv[1]?.endsWith('race-scoreboard.ts')
if (invokedDirectly) main()
