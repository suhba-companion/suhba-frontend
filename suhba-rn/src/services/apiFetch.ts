/**
 * Reads go through `apiGet`, which gives every request a deadline and retries it once.
 *
 * This file used to say the backend slept on Render's free tier and needed the better
 * part of a minute to wake up, and the retry ladder was sized for exactly that: four
 * attempts, a 15 s deadline each, backoffs of 1 + 3 + 6 s — up to roughly 70 s before
 * the user saw anything at all. That premise is long out of date. The service runs on a
 * paid tier and does not sleep (`backend/Suhba/render.yaml` omits `plan:` on purpose, so
 * a blueprint sync cannot downgrade it) and answers in well under a second.
 *
 * The ladder outlived the problem it was built for, and had turned into pure downside:
 * it converted a single hiccup on a reviewer's connection into seventy seconds of
 * spinner with no feedback. That is part of what App Review called out as the app
 * loading and responding very slowly (Guideline 4, 19 December 2026).
 *
 * One retry over an 8 s deadline still covers a dropped packet or a restart mid-deploy
 * and caps the wait at about 17 s. Anything slower than that is a real outage, and the
 * error state with its retry button is a better answer than a longer spinner.
 *
 * Writes deliberately do not use this: re-sending a submission that may already have
 * landed would duplicate it.
 */

const MAX_ATTEMPTS = 2
const REQUEST_TIMEOUT_MS = 8_000
const BACKOFF_MS: readonly number[] = [1_000]
const SERVER_ERROR_FLOOR = 500
const REQUEST_TIMEOUT_STATUS = 408
const TOO_MANY_REQUESTS_STATUS = 429
const NOT_FOUND_STATUS = 404

/** A response the server will keep giving us — a bad request of ours, not a blip. */
class PermanentError extends Error {}

/** 5xx, 408 and 429 are a server having a moment. Other 4xx are our own fault. */
function isTransient(status: number): boolean {
  return (
    status >= SERVER_ERROR_FLOOR ||
    status === REQUEST_TIMEOUT_STATUS ||
    status === TOO_MANY_REQUESTS_STATUS
  )
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * The deadline has to cover reading the body, not just the headers. `fetch` resolves the
 * moment headers arrive, so clearing the timer there disarms the abort while `json()` is
 * still streaming — a backend that dies mid-response then hangs the screen forever with
 * no error and no retry, which is the exact failure this file exists to prevent.
 */
async function fetchWithin<T>(
  url: string,
  read: (res: Response) => Promise<T>,
  init?: RequestInit,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await read(await fetch(url, { ...init, signal: controller.signal }))
  } finally {
    clearTimeout(timer)
  }
}

export interface ApiGetOptions {
  /** Treat a 404 as "nothing there" and resolve to `undefined` instead of throwing. */
  allowNotFound?: boolean
}

function attemptGet<T>(url: string, options: ApiGetOptions): Promise<T | undefined> {
  return fetchWithin(url, async (res) => {
    if (options.allowNotFound === true && res.status === NOT_FOUND_STATUS) return undefined
    if (res.ok) return (await res.json()) as T

    const message = `Request to ${url} failed: ${res.status}`
    throw isTransient(res.status) ? new Error(message) : new PermanentError(message)
  })
}

/**
 * GETs `url`, retrying a sleeping or overloaded backend with a backoff. Resolves to
 * `undefined` only when `allowNotFound` is set and the server answered 404.
 */
export async function apiGet<T>(url: string, options: ApiGetOptions = {}): Promise<T | undefined> {
  let lastError: Error = new Error(`Request to ${url} never ran`)

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      return await attemptGet<T>(url, options)
    } catch (e: unknown) {
      if (e instanceof PermanentError) throw e
      lastError = e instanceof Error ? e : new Error(String(e))
    }

    const backoff = BACKOFF_MS[attempt]
    if (backoff !== undefined) await wait(backoff)
  }

  throw lastError
}

/**
 * A write gets more room than a read — it cannot be retried, so giving up on one that is
 * still in flight risks losing a submission the user typed out. Not the 45 s this was
 * while a cold start had to be waited out, though: that left the button spinning for the
 * better part of a minute against a backend that was never going to answer.
 */
const SUBMIT_TIMEOUT_MS = 20_000

/**
 * POSTs `body` as JSON, once. Writes deliberately do not retry: re-sending a submission
 * that may already have landed would duplicate it. They do get a deadline, so the button
 * cannot sit in its loading state indefinitely against a backend that never answers.
 */
export function apiPost(url: string, body: unknown): Promise<void> {
  return fetchWithin(
    url,
    async (res) => {
      if (!res.ok) throw new Error(`POST to ${url} failed: ${res.status}`)
    },
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    SUBMIT_TIMEOUT_MS,
  )
}
