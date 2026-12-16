export interface DeferredSaver<T> {
  request(value: T): void
  flush(): void
}

/** Keeps persistence durable without putting serialization in a pen-up event. */
export function createDeferredSaver<T>(save: (value: T) => void, delayMs = 500): DeferredSaver<T> {
  let latest: T | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const flush = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    if (latest === undefined) return
    const value = latest
    latest = undefined
    save(value)
  }

  return {
    request(value) {
      latest = value
      if (timer !== undefined) clearTimeout(timer)
      timer = setTimeout(flush, delayMs)
    },
    flush,
  }
}
