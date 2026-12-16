import { describe, expect, it, vi } from 'vitest'
import { createDeferredSaver } from '../../src/shell'

describe('deferred page persistence', () => {
  it('keeps three rapid finished strokes off the synchronous input path and saves only the newest page', () => {
    vi.useFakeTimers()
    const saved: number[] = []
    const saver = createDeferredSaver((value: number) => saved.push(value), 400)
    saver.request(1)
    saver.request(2)
    saver.request(3)
    expect(saved).toEqual([])
    vi.advanceTimersByTime(400)
    expect(saved).toEqual([3])
    vi.useRealTimers()
  })

  it('flushes the latest stroke before a page closes', () => {
    const saved: string[] = []
    const saver = createDeferredSaver((value: string) => saved.push(value))
    saver.request('latest stroke')
    saver.flush()
    expect(saved).toEqual(['latest stroke'])
  })
})
