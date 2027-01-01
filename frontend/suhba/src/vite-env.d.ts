/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Sentry project key (DSN). Empty or missing = error reporting is off. */
  readonly VITE_SENTRY_DSN?: string
}
