/* The Sentry half of errorReports.ts, in a file of its own: it is fetched only
   on the first failure, and named imports keep the unused parts out. */

// Der Dateiname ist nicht beliebig: Vite benennt den Chunk danach, und das
// Muster unter `globIgnores` in vite.config.ts hält genau diesen Chunk aus dem
// Vorabspeicher der PWA heraus. Wird die Datei umbenannt, greift das Muster
// stillschweigend nicht mehr und jeder Besuch lädt Sentry wieder mit.

import {
  captureException,
  captureMessage,
  eventFiltersIntegration,
  httpContextIntegration,
  init,
  linkedErrorsIntegration,
} from '@sentry/browser'

export { captureException, captureMessage }

export function start(dsn: string) {
  init({
    dsn,
    environment: window.location.hostname,
    // By hand instead of the defaults: no click trail, no session per visit.
    defaultIntegrations: false,
    integrations: [eventFiltersIntegration(), linkedErrorsIntegration(), httpContextIntegration()],
    // Only our own code — not the visitor's browser extensions.
    allowUrls: [window.location.origin],
    dataCollection: { userInfo: false, cookies: false, urlQueryParams: false, httpBodies: [] },
  })
}
