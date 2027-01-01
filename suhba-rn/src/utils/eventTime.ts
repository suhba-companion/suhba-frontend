import type { TFunction } from 'i18next'
import type { Event } from '../types'

const VIENNA = 'Europe/Vienna'

/**
 * Built once, not per call.
 *
 * `toLocaleTimeString(locale, options)` constructs a fresh `Intl.DateTimeFormat`
 * internally every single time, and on Hermes that bridges out to ICU — the slow path.
 * This runs at least twice per event row, so mounting the Events tab was paying for
 * twenty to forty of them before it could paint.
 */
const VIENNA_CLOCK = new Intl.DateTimeFormat('de-AT', {
  hour: '2-digit', minute: '2-digit', timeZone: VIENNA,
})

export function formatEventClock(isoStr: string): string {
  return VIENNA_CLOCK.format(new Date(isoStr))
}

type EventTime = Pick<Event, 'startTime' | 'endTime' | 'startPrayer'>

/**
 * An event announced as "nach dem Maghrib-Gebet" has no clock time of its own:
 * startTime only anchors sorting. Printing it would claim a precision the
 * announcement never gave, so the prayer is shown instead.
 */
export function formatEventTime(event: EventTime, t: TFunction): string {
  if (event.startPrayer !== undefined) {
    return t('events.afterPrayer', { prayer: event.startPrayer })
  }
  const start = formatEventClock(event.startTime)
  return event.endTime !== undefined ? `${start} – ${formatEventClock(event.endTime)}` : start
}
