import { useCallback, useEffect, useRef, useState } from 'react'
import type { ResourceCache } from '../services/resourceCache'

export interface CachedResourceState<T> {
  data: T | undefined
  loading: boolean
  error: Error | null
  retry: () => void
}

/**
 * Reads `cache`, showing what it holds immediately and refreshing behind it.
 *
 * The rule that does the work is in `loading`: it is only ever true when there is
 * nothing on screen to keep. A refresh that happens behind existing content — a tab
 * switch, a settled location fix, a stale entry — reports `loading: false` throughout
 * and swaps the new data in when it arrives, so the user never sees a list they were
 * already reading replaced by a spinner. `error` follows the same rule: a refresh that
 * fails leaves the last good data up rather than throwing an error screen over it.
 */
export function useCachedResource<T>(
  cache: ResourceCache<T>,
  key: string,
  fetcher: () => Promise<T>,
): CachedResourceState<T> {
  const [data, setData] = useState<T | undefined>(() => cache.peek())
  const [loading, setLoading] = useState<boolean>(() => cache.peek() === undefined)
  const [error, setError] = useState<Error | null>(null)
  const [attempt, setAttempt] = useState(0)

  // The fetcher closes over this render's position, and is deliberately not an effect
  // dependency: `key` already encodes everything about it that should re-trigger a
  // fetch, and an inline arrow would otherwise re-run the effect on every render.
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  useEffect(() => {
    const cached = cache.peek()
    if (cached !== undefined) {
      setData(cached)
      setError(null)
    }

    // `cached !== undefined` guards a `T` that can itself be `undefined` — a detail
    // lookup that legitimately resolved to "no such spot". Without it such an entry
    // reads as "nothing cached" to `peek` and as "fresh" to `needsRefresh`, and the
    // screen sits empty without ever fetching until the TTL runs out.
    if (cached !== undefined && !cache.needsRefresh(key)) {
      setLoading(false)
      return
    }

    let cancelled = false
    if (cached === undefined) setLoading(true)

    cache
      .load(key, () => fetcherRef.current())
      .then((value) => {
        if (cancelled) return
        setData(value)
        setError(null)
      })
      .catch((e: unknown) => {
        // A request abandoned by a tab switch must not strand the view in an error
        // state it never retries out of — and neither must a failed refresh that still
        // has good content underneath it.
        //
        // `peek(key)`, not `peek()`: only data fetched for *this* key is an answer to
        // the question the screen is asking. Holding Wien-Mitte's list while the user
        // stands in Floridsdorf is something to paint, not something that makes the
        // failure harmless — and swallowing the error there left the screen showing
        // distances measured from the wrong place, with no spinner, no error and no
        // retry button to escape by.
        if (cancelled || cache.peek(key) !== undefined) return
        setError(e instanceof Error ? e : new Error(String(e)))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [cache, key, attempt])

  const retry = useCallback((): void => {
    cache.clear()
    setAttempt((n) => n + 1)
  }, [cache])

  return { data, loading, error, retry }
}
