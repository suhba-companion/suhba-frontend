import { useEffect, useState } from 'react'
import * as Location from 'expo-location'
import { VIENNA_CENTER } from '../theme/tokens'
import { haversineKm } from '../utils/geo'

export interface GeoPosition {
  lat: number
  lng: number
}

export type GeoStatus = 'pending' | 'ready' | 'denied' | 'unavailable' | 'out-of-area'

export interface GeoState {
  pos: GeoPosition
  status: GeoStatus
}

/** The web passed `{ timeout: 8000, maximumAge: 60_000 }`; expo-location has neither. */
const MAX_AGE_MS = 60_000
const TIMEOUT_MS = 8_000

/**
 * How far from Wien-Mitte a fix may sit and still be used as the query centre.
 *
 * Suhba is a Vienna app: every read is a `radiusKm=15` query around the position this
 * hook returns, and the backend filters hard on that distance. A real fix outside the
 * city therefore returns nothing at all — Gebetsorte reads "0 Orte. Keine Gebetsorte
 * gefunden. Passe deine Filter an.", Events reads "Keine Events gefunden.", the map has
 * no pins, and no banner fires, because `status` is a perfectly healthy 'ready'.
 *
 * That is what App Review would see. The reviewer sits in Cupertino, and after the last
 * rejection they will certainly tap "Erlauben" to check this build's permission dialog —
 * which is the one path that empties the app. Worse, the first frame renders from
 * Wien-Mitte, so the list visibly fills with every prayer spot and then empties.
 *
 * 30 km covers Vienna and its immediate surroundings with room to spare (the city is
 * ~20 km across, and a fix in Schwechat or Klosterneuburg should still behave normally).
 * Beyond it the honest answer is Vienna's own content measured from Wien-Mitte, plus a
 * banner saying so — not an empty app.
 */
const SERVICE_AREA_RADIUS_KM = 30

/**
 * Turns a real fix into the state the app should act on.
 *
 * Distances stay truthful either way: inside the area they are measured from where the
 * user is, outside it from Wien-Mitte, and `out-of-area` is what tells the screens to
 * say so.
 */
function fromFix(lat: number, lng: number): GeoState {
  const km = haversineKm(lat, lng, VIENNA_CENTER.lat, VIENNA_CENTER.lng)
  if (km > SERVICE_AREA_RADIUS_KM) {
    return { pos: VIENNA_CENTER, status: 'out-of-area' }
  }
  return { pos: { lat, lng }, status: 'ready' }
}

// One fix is shared by every hook instance. Without this, opening Orte starts two
// independent fixes — one for the banner, one for the `radiusKm` query — which can
// settle on different coordinates, and every tab switch re-fixes from scratch instead
// of reusing a reading that is seconds old.
let pending: Promise<GeoState> | null = null
let cached: { state: GeoState; at: number } | null = null

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ])
}

async function resolvePosition(): Promise<GeoState> {
  // The permission dialog has to be awaited to the end. Asking and then reading a
  // position while the system sheet is still open answers "denied" on the user's
  // behalf, which is how the iOS port showed "Standort nicht verfügbar" before anyone
  // had tapped anything.
  let granted = false
  try {
    const { status } = await Location.requestForegroundPermissionsAsync()
    granted = status === Location.PermissionStatus.GRANTED
  } catch {
    // A throwing permission call used to reject out of this function unhandled, which
    // left `status` on 'pending' forever and the banner mid-spin.
    return { pos: VIENNA_CENTER, status: 'unavailable' }
  }
  if (!granted) {
    return { pos: VIENNA_CENTER, status: 'denied' }
  }
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: MAX_AGE_MS })
    if (last !== null) {
      return fromFix(last.coords.latitude, last.coords.longitude)
    }
    const p = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      TIMEOUT_MS,
    )
    return fromFix(p.coords.latitude, p.coords.longitude)
  } catch {
    return { pos: VIENNA_CENTER, status: 'unavailable' }
  }
}

function getPosition(): Promise<GeoState> {
  if (cached !== null && Date.now() - cached.at < MAX_AGE_MS) return Promise.resolve(cached.state)
  if (pending !== null) return pending
  pending = resolvePosition()
    .then((state) => {
      // Only a real fix is worth caching; a denial should be re-askable later.
      // 'out-of-area' counts: the device answered, it just answered from outside
      // Vienna. Leaving it uncached would re-run the whole fix on every tab switch.
      if (state.status === 'ready' || state.status === 'out-of-area') {
        cached = { state, at: Date.now() }
      }
      return state
    })
    .finally(() => {
      pending = null
    })
  return pending
}

export function useGeolocation(): GeoPosition {
  const { pos } = useGeolocationState()
  return pos
}

export function useGeolocationState(): GeoState {
  const [state, setState] = useState<GeoState>(
    () => cached?.state ?? { pos: VIENNA_CENTER, status: 'pending' },
  )

  useEffect(() => {
    let cancelled = false
    void getPosition().catch(() => ({
      pos: VIENNA_CENTER, status: 'unavailable' as GeoStatus,
    })).then((next) => {
      if (!cancelled) setState(next)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
