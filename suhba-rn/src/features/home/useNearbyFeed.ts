import { useMemo } from 'react'
import type { Event, FeedEvent, PrayerSpot } from '../../types'
import { getUpcomingEvents, eventsCache } from '../../services/eventService'
import { getSpots, spotsCache } from '../../services/masjidiService'
import { positionKey } from '../../services/resourceCache'
import { useCachedResource } from '../../hooks/useCachedResource'
import { useGeolocation } from '../../hooks/useGeolocation'

interface UseNearbyFeedReturn {
  items: readonly FeedEvent[]
  loading: boolean
  error: Error | null
}

const VIENNA = 'Europe/Vienna'

function viennaDayKey(date: Date): string {
  return new Intl.DateTimeFormat('de-AT', {
    timeZone: VIENNA, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date)
}

function isToday(date: Date): boolean {
  return viennaDayKey(date) === viennaDayKey(new Date())
}

function formatFeedTime(isoStr: string): string {
  const d = new Date(isoStr)
  const time = d.toLocaleTimeString('de-AT', {
    hour: '2-digit', minute: '2-digit', timeZone: VIENNA,
  })
  if (isToday(d)) return `Heute ${time}`
  const day = d.toLocaleDateString('de-AT', { weekday: 'short', timeZone: VIENNA })
  return `${day} ${time}`
}

function byDistance<T extends { distanceKm?: number }>(a: T, b: T): number {
  return (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
}

function spotToFeedEvent(spot: PrayerSpot): FeedEvent {
  return {
    id: `spot-${spot.id}`,
    title: spot.name,
    location: spot.district || spot.address,
    address: spot.address,
    district: spot.district,
    distanceKm: spot.distanceKm,
    tag: spot.type,
    time: spot.jumaTime ? `Juma ${spot.jumaTime}` : 'Offen',
    kind: 'spot',
    lat: spot.lat,
    lng: spot.lng,
  }
}

function eventToFeedEvent(event: Event): FeedEvent {
  return {
    id: `event-${event.id}`,
    title: event.title,
    location: event.district || event.address,
    address: event.address,
    district: event.district,
    distanceKm: event.distanceKm,
    tag: event.categories[0] ?? 'Sonstige',
    time: formatFeedTime(event.startTime),
    kind: 'event',
    lat: event.lat,
    lng: event.lng,
  }
}

const NO_SPOTS: readonly PrayerSpot[] = []
const NO_EVENTS: readonly Event[] = []

export function useNearbyFeed(): UseNearbyFeedReturn {
  const userPos = useGeolocation()
  const key = positionKey(userPos)

  // The same two caches the Orte and Events tabs read, so the feed is warm the moment
  // either tab has been open — and opening a tab after the feed costs no fetch at all.
  const spots = useCachedResource(spotsCache, key, () => getSpots(userPos))
  const events = useCachedResource(eventsCache, key, () => getUpcomingEvents(userPos))

  const items = useMemo(() => {
    const result: FeedEvent[] = []

    const nearestSpot = [...(spots.data ?? NO_SPOTS)].sort(byDistance)[0]
    if (nearestSpot) result.push(spotToFeedEvent(nearestSpot))

    const nextEvent = [...(events.data ?? NO_EVENTS)].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
    )[0]
    if (nextEvent) result.push(eventToFeedEvent(nextEvent))

    return result
  }, [spots.data, events.data])

  const someFailed = spots.error !== null || events.error !== null

  return {
    items,
    // A warm half must not be hidden because the other half is still cold: opening Orte
    // first and then Start used to throw away the spot card it already had and spin.
    loading: items.length === 0 && (spots.loading || events.loading),
    // An empty feed whose halves errored is an error, not "nichts in der Nähe". The old
    // rule demanded *both* halves fail, so a 500 on the spots endpoint plus a genuinely
    // empty event week rendered a server fault as a factual claim about Vienna.
    error: items.length === 0 && someFailed ? (spots.error ?? events.error) : null,
  }
}
