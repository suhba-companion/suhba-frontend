/* Reports failures in the visitor's browser to Sentry (free Developer plan):
   script errors, rejected promises, images and files that did not load.

   Sentry is only fetched once something has failed. A visit without a failure
   sends nothing to anyone — the privacy text relies on that. */

/**
 * The project key: Sentry → Settings → Projects → Client Keys (DSN).
 * It only allows sending reports, so it may be public, which is why it lives
 * in `.env.production` like the API address. Empty = switched off.
 * Filling it in needs the matching paragraph in `legal.datenschutz` —
 * in both `locales/de.json` and `locales/en.json`.
 */
const SENTRY_DSN: string = import.meta.env.VITE_SENTRY_DSN ?? ''

/** Per page view, so that an endless error does not use up the free quota. */
const MAX_REPORTS = 10

type Sentry = typeof import('./sentry')

let sentry: Promise<Sentry> | undefined
const reported = new Set<string>()

const load = () =>
  (sentry ??= import('./sentry').then((S) => {
    S.start(SENTRY_DSN)
    return S
  }))

/** Every failure once. If Sentry cannot be reached, the app carries on. */
function report(key: string, send: (S: Sentry) => void) {
  if (reported.has(key) || reported.size >= MAX_REPORTS) return
  reported.add(key)
  load().then(send, () => {})
}

const reportError = (error: unknown) => report(String(error), (S) => S.captureException(error))

/** The address of an image, script or stylesheet that did not load. */
function failedAddress(target: EventTarget | null): string | null {
  if (target instanceof HTMLImageElement) return target.currentSrc || target.src
  if (target instanceof HTMLScriptElement) return target.src
  if (target instanceof HTMLLinkElement) return target.href
  return null
}

export function watchForErrors() {
  if (!SENTRY_DSN || !import.meta.env.PROD) return

  // Capture phase: load errors of images and files do not bubble.
  window.addEventListener(
    'error',
    (event) => {
      const address = failedAddress(event.target)
      if (address) {
        const message = `Did not load: ${address}`
        report(message, (S) =>
          S.captureMessage(message, { level: 'error', fingerprint: [message] }),
        )
      } else if (event.error) {
        reportError(event.error)
      }
    },
    true,
  )
  window.addEventListener('unhandledrejection', (event) => reportError(event.reason))
}
