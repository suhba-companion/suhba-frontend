import type { PrayerTimings } from '../../services/prayerTimesService'

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'

export interface Prayer {
  key: PrayerKey
  nameDE: string
  nameAR: string
  time: string
}

export interface NextPrayer {
  prayer: Prayer
  minutesLeft: number
}

const PRAYER_META: Array<{ key: PrayerKey; nameDE: string; nameAR: string }> = [
  { key: 'fajr',    nameDE: 'Fajr',    nameAR: 'الفجر' },
  { key: 'dhuhr',   nameDE: 'Dhuhr',   nameAR: 'الظهر' },
  { key: 'asr',     nameDE: 'Asr',     nameAR: 'العصر' },
  { key: 'maghrib', nameDE: 'Maghrib', nameAR: 'المغرب' },
  { key: 'isha',    nameDE: 'Isha',    nameAR: 'العشاء' },
]

export function buildPrayers(timings: PrayerTimings): Prayer[] {
  return PRAYER_META.map((m) => ({ ...m, time: timings[m.key] }))
}

function toMinutes(time: string): number {
  const [h, min] = time.split(':').map(Number)
  return h * 60 + min
}

/**
 * The wall clock in Vienna, which is the only clock these times are expressed in.
 *
 * Built once at module level rather than per call: constructing an `Intl.DateTimeFormat`
 * bridges out to ICU on Hermes and is the slow path, and this runs on every clock tick.
 */
const VIENNA_CLOCK = new Intl.DateTimeFormat('de-AT', {
  timeZone: 'Europe/Vienna',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/**
 * Minutes since midnight **in Vienna**.
 *
 * `new Date().getHours()` reads the device's time zone, but `prayer.time` comes from the
 * IZW calendar as a Vienna wall-clock string. On a device set to any other zone the two
 * were compared as if they were the same clock: on App Review's Cupertino device that is
 * a nine-hour error, so the countdown named the wrong prayer and disagreed with the list
 * of times printed directly beneath it. Every other date path in the app already pins
 * `Europe/Vienna`; this one did not.
 */
function viennaMinutesNow(): number {
  const parts = VIENNA_CLOCK.formatToParts(new Date())
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0')
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0')
  // de-AT renders midnight as "24" in some ICU builds; normalise it back to 0.
  return (hour % 24) * 60 + minute
}

export function getNextPrayer(prayers: Prayer[]): NextPrayer {
  const currentMinutes = viennaMinutesNow()

  for (const prayer of prayers) {
    const prayerMinutes = toMinutes(prayer.time)
    if (currentMinutes < prayerMinutes) {
      return { prayer, minutesLeft: prayerMinutes - currentMinutes }
    }
  }

  const fajr = prayers[0]
  const fajrMinutes = toMinutes(fajr.time)
  return { prayer: fajr, minutesLeft: 24 * 60 - currentMinutes + fajrMinutes }
}

export function formatCountdown(minutesLeft: number): string {
  const h = Math.floor(minutesLeft / 60)
  const m = minutesLeft % 60
  if (h > 0) return `${h}h ${m} Min.`
  return `${m} Min.`
}
