import { useState, useEffect, useMemo, useCallback } from 'react'
import type { Event, EventAudience, EventCategory, EventLanguage } from '../../types'
import { getUpcomingEvents } from '@services/eventService'
import { useGeolocationState, isGeoResolved } from '../../hooks/useGeolocation'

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
}

function isToday(dateStr: string): boolean {
  const d = new Date(dateStr)
  const now = new Date()
  return d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
}

function isThisWeek(dateStr: string): boolean {
  const d = new Date(dateStr)
  const now = new Date()
  const weekEnd = new Date(now)
  weekEnd.setDate(now.getDate() + 7)
  return d >= now && d <= weekEnd
}

export function useEvents(): UseEventsReturn {
  const { pos: userPos, status: geoStatus } = useGeolocationState()
  const [events, setEvents] = useState<readonly Event[]>([])
  const [activeFilter, setActiveFilter] = useState<EventFilter>('Alle')
  const [audienceFilter, setAudienceFilter] = useState<EventAudience | null>(null)
  const [languageFilter, setLanguageFilter] = useState<EventLanguage | null>(null)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (!isGeoResolved(geoStatus)) return
    let cancelled = false
    setLoading(true)
    getUpcomingEvents(userPos)
      .then((e) => { if (!cancelled) setEvents(e) })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)))
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [userPos, geoStatus])

  const filteredEvents = useMemo(() => {
    let result = events
    if (activeFilter === 'Heute') result = result.filter((e) => isToday(e.startTime))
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
    loading, error,
  }
}
