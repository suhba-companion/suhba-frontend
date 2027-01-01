/**
 * A one-slot, stale-while-revalidate cache shared by every screen that reads the same
 * collection.
 *
 * Spots and events are each read from two places — the Start feed and their own tab —
 * and both read them again whenever the geolocation hook settles from Vienna-Mitte onto
 * a real fix. Every one of those reads used to be a cold fetch behind a full-screen
 * spinner, so a first launch flashed a spinner for the feed, a second one the moment the
 * location dialog was answered, and another on every tab switch for the rest of the
 * session. App Review called that out as the app loading and refreshing very slowly
 * (Guideline 4, 19 December 2026).
 *
 * `usePrayerTimes` already solved its half of this with a module-level session cache;
 * this is the same idea, generalised, with one addition that matters: `peek` returns the
 * last value whatever key it was fetched under. A position change must not blank the
 * screen — it is a reason to refresh in the background, not a reason to show a spinner
 * over a list we already have.
 */

const DEFAULT_TTL_MS = 5 * 60_000

interface Entry<T> {
  key: string
  value: T
  at: number
}

export class ResourceCache<T> {
  private entry: Entry<T> | null = null
  private inFlight: { key: string; promise: Promise<T> } | null = null

  constructor(private readonly ttlMs: number = DEFAULT_TTL_MS) {}

  /** The last value held, under any key, or `undefined` if nothing has loaded yet. */
  peek(): T | undefined {
    return this.entry?.value
  }

  /** True when what we hold was fetched for another key, or has gone stale. */
  needsRefresh(key: string): boolean {
    if (this.entry === null) return true
    if (this.entry.key !== key) return true
    return Date.now() - this.entry.at >= this.ttlMs
  }

  /**
   * Runs `fetcher` unless an identical request is already in the air, in which case the
   * two callers share one network round trip. That is what stops the Start feed and the
   * Orte tab from both fetching when the position settles while the user is switching.
   */
  load(key: string, fetcher: () => Promise<T>): Promise<T> {
    const current = this.inFlight
    if (current !== null && current.key === key) return current.promise

    const promise = fetcher().then((value) => {
      this.entry = { key, value, at: Date.now() }
      return value
    })

    // A rejection must not be remembered as the answer, or one failed fetch is also the
    // last one for the rest of the session.
    const tracked = { key, promise }
    this.inFlight = tracked
    void promise.catch(() => undefined).finally(() => {
      if (this.inFlight === tracked) this.inFlight = null
    })

    return promise
  }

  /** Drops everything, so the next read is a real fetch. Used by the retry buttons. */
  clear(): void {
    this.entry = null
    this.inFlight = null
  }
}

/**
 * Rounds a fix to roughly 100 m before it becomes a cache key. GPS jitters by a few
 * metres while the phone sits on a table, and without this every jitter would read as a
 * new position and refetch.
 */
export function positionKey(pos: { lat: number; lng: number }): string {
  return `${pos.lat.toFixed(3)},${pos.lng.toFixed(3)}`
}
