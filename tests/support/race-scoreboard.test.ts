import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { formatPoints, raceProblems, syncRace, weightFor } from '../../scripts/race-scoreboard.ts'

const root = join(import.meta.dirname, '..', '..')

describe('race scoreboard', () => {
  it('weights a P0 feature above a P3 feature', () => {
    expect(weightFor('P0')).toBe(3)
    expect(weightFor('P1')).toBe(2)
    expect(weightFor('P3')).toBe(0.5)
    expect(formatPoints(5 * 3)).toBe('15')
    expect(formatPoints(5 * 0.5)).toBe('2.5')
    expect(formatPoints(1 * 0.5)).toBe('0.5')
  })

  it('matches the queue and is not stale', () => {
    const queue = readFileSync(join(root, 'WORK_QUEUE.md'), 'utf8')
    const race = readFileSync(join(root, 'RACE.md'), 'utf8')
    expect(raceProblems(queue, race)).toEqual([])
    expect(syncRace(queue, race).markdown).toBe(race)
  })
})
