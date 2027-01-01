import { useState, useMemo, useCallback } from 'react'
import type { Event, EventAudience, EventCategory, EventLanguage } from '../../types'
import { getUpcomingEvents, eventsCache } from '../../services/eventService'
import { positionKey } from '../../services/resourceCache'
import { useCachedResource } from '../../hooks/useCachedResource'
import { useGeolocation } from '../../hooks/useGeolocation'

export type EventFilter = 'Alle' | 'Heute' | 'Diese Woche' | EventCategory

interface UseEventsReturn {
  events: readonly Event[]
  filteredEvents: readonly Event[]
  activeFilter: EventFilter
  setFilter: (f: EventFilter) => void
  // Audience is its own axis rather than another `EventFilter` value, so picking
  // "Nur Schwestern" narrows the current category instead of replacing it.
  audienceFilter: EventAudience | null
  setAudienceFilter: (a: EventAudience | null) => void
  // Same idea for the language: it narrows whatever else is picked, it does not
  // replace it. An event that states no language is filtered out once one is picked.
  languageFilter: EventLanguage | null
  setLanguageFilter: (l: EventLanguage | null) => void
  query: string
  setQuery: (q: string) => void
  loading: boolean
  error: Error | null
  retry: () => void
}

const VIENNA = 'Europe/Vienna'

// Built once: constructing an `Intl.DateTimeFormat` bridges out to ICU on Hermes, and
// the "Heute" filter below used to build two of them for every event it looked at.
const VIENNA_DAY = new Intl.DateTimeFormat('de-AT', {
  timeZone: VIENNA, year: 'numeric', month: '2-digit', day: '2-digit',
})

function viennaDayKey(date: Date): string {
  return VIENNA_DAY.format(date)
}

// "Heute" has to mean today in Vienna, the same zone every date on screen is printed
// in. Comparing in the device zone puts an evening event on the wrong day abroad.
// `today` is computed by the caller and passed in, so filtering N events costs one
// formatting of today's date instead of N.
function isToday(dateStr: string, today: string): boolean {
  return viennaDayKey(new Date(dateStr)) === today
}

function isThisWeek(dateStr: string): boolean {
  const d = new Date(dateStr)
  const now = new Date()
  const weekEnd = new Date(now)
  weekEnd.setDate(now.getDate() + 7)
  return d >= now && d <= weekEnd
}

const NO_EVENTS: readonly Event[] = []

export function useEvents(): UseEventsReturn {
  const userPos = useGeolocation()
  const [activeFilter, setActiveFilter] = useState<EventFilter>('Alle')
  const [audienceFilter, setAudienceFilter] = useState<EventAudience | null>(null)
  const [languageFilter, setLanguageFilter] = useState<EventLanguage | null>(null)
  const [query, setQuery] = useState('')

  // Shared with the Start feed, so whichever of the two loads first pays for both.
  const { data, loading, error, retry } = useCachedResource(
    eventsCache,
    positionKey(userPos),
    () => getUpcomingEvents(userPos),
  )
  const events = data ?? NO_EVENTS

  const filteredEvents = useMemo(() => {
    let result = events
    if (activeFilter === 'Heute') {
      const today = viennaDayKey(new Date())
      result = result.filter((e) => isToday(e.startTime, today))
    }
    else if (activeFilter === 'Diese Woche') result = result.filter((e) => isThisWeek(e.startTime))
    else if (activeFilter !== 'Alle') result = result.filter((e) => e.categories.includes(activeFilter))
    if (audienceFilter !== null) result = result.filter((e) => e.audience === audienceFilter)
    if (languageFilter !== null) {
      result = result.filter((e) => e.languages.includes(languageFilter))
    }
    if (query.trim() !== '') {
      const q = query.toLowerCase()
      result = result.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.organizer?.toLowerCase().includes(q) ||
          e.address.toLowerCase().includes(q) ||
          e.district.toLowerCase().includes(q) ||
          e.description?.toLowerCase().includes(q) ||
          e.categories.some((c) => c.toLowerCase().includes(q)),
      )
    }
    return [...result].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
    )
  }, [events, activeFilter, audienceFilter, languageFilter, query])

  const setFilter = useCallback((f: EventFilter) => setActiveFilter(f), [])
  const handleSetAudienceFilter = useCallback((a: EventAudience | null) => setAudienceFilter(a), [])
  const handleSetLanguageFilter = useCallback((l: EventLanguage | null) => setLanguageFilter(l), [])
  const handleSetQuery = useCallback((q: string) => setQuery(q), [])

  return {
    events, filteredEvents,
    activeFilter, setFilter,
    audienceFilter, setAudienceFilter: handleSetAudienceFilter,
    languageFilter, setLanguageFilter: handleSetLanguageFilter,
    query, setQuery: handleSetQuery,
    loading, error, retry,
  }
}
