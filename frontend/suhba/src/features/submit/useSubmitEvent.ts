import { useState } from 'react'
import i18next from 'i18next'
import type {
  EventAudience, EventCategory, EventLanguage, EventRecurrence, PrayerName,
} from '../../types'
import { toSafeHttpUrl } from '@utils/url'
import { geocodeAddress } from '@utils/geocode'
import { MAX_LENGTH, lengthError, apiErrorMessage } from '@utils/submitValidation'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

// Vienna centre — used when the user doesn't pick a precise location

const PRAYER_TO_ENUM: Record<PrayerName, string> = {
  Fajr:    'FAJR',
  Dhuhr:   'DHUHR',
  Asr:     'ASR',
  Maghrib: 'MAGHRIB',
  Isha:    'ISHA',
}

const LANGUAGE_TO_ENUM: Record<EventLanguage, string> = {
  Deutsch:  'GERMAN',
  Englisch: 'ENGLISH',
  Arabisch: 'ARABIC',
}

const AUDIENCE_TO_ENUM: Record<EventAudience, string> = {
  'Nur Schwestern': 'SISTERS_ONLY',
  'Nur Brüder':     'BROTHERS_ONLY',
}

const RECURRENCE_TO_ENUM: Record<EventRecurrence, string> = {
  'Wöchentlich':     'WEEKLY',
  'Zweiwöchentlich': 'BIWEEKLY',
  'Monatlich':       'MONTHLY',
}

const CATEGORY_TO_ENUM: Record<EventCategory, string> = {
  Gebet:     'PRAYER',
  Vortrag:   'LECTURE',
  Kurs:      'CLASS',
  Workshop:  'WORKSHOP',
  Community: 'COMMUNITY',
  Jugend:    'YOUTH',
  Sport:     'SPORT',
  Spende:    'FUNDRAISER',
  'Neue Muslime': 'NEW_MUSLIMS',
  Sonstige:  'OTHER',
}

function toInstant(datetimeLocal: string): string {
  // datetime-local gives "YYYY-MM-DDTHH:mm" as *local* wall-clock time. Date parses it
  // in the browser's zone, so toISOString() yields the real UTC instant the backend stores.
  const parsed = new Date(datetimeLocal)
  return Number.isNaN(parsed.getTime()) ? datetimeLocal : parsed.toISOString()
}

export interface EventFormData {
  title: string
  categories: EventCategory[]
  // Empty is allowed: an announcement that names no language should not force a guess.
  languages: EventLanguage[]
  address: string
  district: string
  startTime: string
  endTime: string
  // Empty when the event starts at a clock time; a prayer when the announcement only
  // says "nach dem Maghrib-Gebet". The backend then derives startTime's time of day.
  startPrayer: PrayerName | ''
  // Empty for a one-off event. When set, startTime is the first occurrence of a series
  // and the app works the later ones out itself.
  recurrence: EventRecurrence | ''
  // "YYYY-MM-DD"; empty means the series runs open-ended.
  recurrenceUntil: string
  description: string
  organizer: string
  registrationUrl: string
  requiresRegistration: boolean
  // Empty when the event is open to everyone, which is the default.
  audience: EventAudience | ''
  isFree: boolean
  // The entry price in euro, as typed. Empty means the organiser named no price, which
  // is not the same as free. Sent as cents, so no fraction of a cent can be stored.
  price: string
  // The typed price is the cheapest of several tiers, shown to readers as "ab 99 €".
  priceFrom: boolean
}

export type EventFormErrors = Partial<Record<keyof EventFormData, string>>
type SubmitStatus = 'idle' | 'loading' | 'success' | 'error'

export interface UseSubmitEventReturn {
  data: EventFormData
  errors: EventFormErrors
  status: SubmitStatus
  /** Die Begründung des Servers, wenn er die Einreichung abgelehnt hat. */
  errorDetail: string | null
  update: <K extends keyof EventFormData>(field: K, value: EventFormData[K]) => void
  selectStartPrayer: (prayer: PrayerName | '') => void
  selectRecurrence: (recurrence: EventRecurrence | '') => void
  submit: () => Promise<void>
}

/** Was eine Feldgruppe des Formulars von useSubmitEvent braucht. */
export type EventFieldsForm = Pick<UseSubmitEventReturn, 'data' | 'errors' | 'update'>

const INITIAL_DATA: EventFormData = {
  title: '',
  categories: [],
  languages: [],
  address: '',
  district: '',
  startTime: '',
  endTime: '',
  startPrayer: '',
  recurrence: '',
  recurrenceUntil: '',
  description: '',
  organizer: '',
  registrationUrl: '',
  requiresRegistration: false,
  audience: '',
  isFree: false,
  price: '',
  priceFrom: false,
}

const CENTS_PER_EURO = 100

/**
 * The typed euro amount as cents, or null when the field is empty or not a usable
 * price. A comma is accepted because that is how a euro amount is written in German.
 */
function priceToCents(price: string): number | null {
  const trimmed = price.trim().replace(',', '.')
  if (trimmed === '') return null
  const value = Number(trimmed)
  return Number.isFinite(value) && value >= 0 ? Math.round(value * CENTS_PER_EURO) : null
}

function validate(data: EventFormData): EventFormErrors {
  const errors: EventFormErrors = {}
  // Nur setzen, wenn es wirklich eine Meldung gibt: ein Schlüssel mit `undefined` zählt
  // in `Object.keys` mit und würde das Absenden stumm blockieren.
  const capped = (field: keyof EventFormErrors, value: string, max: number): void => {
    const message = lengthError(value, max)
    if (message) errors[field] = message
  }
  if (!data.title.trim()) errors.title = i18next.t('submit.event.titleRequired')
  else capped('title', data.title, MAX_LENGTH.title)
  if (data.categories.length === 0) errors.categories = i18next.t('submit.event.categoryRequired')
  if (!data.address.trim()) errors.address = i18next.t('submit.event.addressRequired')
  else capped('address', data.address, MAX_LENGTH.address)
  if (!data.district.trim()) errors.district = i18next.t('submit.event.districtRequired')
  else capped('district', data.district, MAX_LENGTH.district)
  // Das Backend deckelt diese Felder mit @Size. Ohne Spiegelung hier kam das 400 erst
  // nach dem Absenden zurück, und zwar als "Etwas ist schiefgelaufen" ohne Feldbezug.
  capped('description', data.description, MAX_LENGTH.description)
  capped('organizer', data.organizer, MAX_LENGTH.organizer)
  if (!data.startTime) {
    errors.startTime = data.startPrayer
      ? i18next.t('submit.event.startDateRequired')
      : i18next.t('submit.event.startTimeRequired')
  }
  // Mirrors the backend's own guard, so a series that ends before it starts is caught
  // on the field rather than coming back as a nameless failed submit.
  if (data.recurrence && data.recurrenceUntil && data.startTime
      && data.recurrenceUntil < data.startTime.slice(0, 10)) {
    errors.recurrenceUntil = i18next.t('submit.event.recurrenceUntilInvalid')
  }
  if (data.registrationUrl.trim() && toSafeHttpUrl(data.registrationUrl) === undefined) {
    errors.registrationUrl = i18next.t('submit.event.registrationUrlInvalid')
  }
  // Mirrors the backend's guard and the CHECK constraint behind it: a free event
  // carries no price, and a negative or unreadable amount is not a price at all.
  if (data.price.trim() && priceToCents(data.price) === null) {
    errors.price = i18next.t('submit.event.priceInvalid')
  } else if (data.price.trim() && data.isFree) {
    errors.price = i18next.t('submit.event.priceNotFree')
  }
  return errors
}

export function useSubmitEvent(): UseSubmitEventReturn {
  const [data, setData] = useState<EventFormData>(INITIAL_DATA)
  const [errors, setErrors] = useState<EventFormErrors>({})
  const [status, setStatus] = useState<SubmitStatus>('idle')
  const [errorDetail, setErrorDetail] = useState<string | null>(null)

  const update = <K extends keyof EventFormData>(field: K, value: EventFormData[K]): void => {
    setData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  // A prayer start carries no announced end time, so switching to it clears the end.
  const selectStartPrayer = (prayer: PrayerName | ''): void => {
    setData((prev) => ({ ...prev, startPrayer: prayer, endTime: prayer ? '' : prev.endTime }))
  }

  // An end date only means anything for a series, so dropping back to a one-off clears it.
  const selectRecurrence = (recurrence: EventRecurrence | ''): void => {
    setData((prev) => ({
      ...prev, recurrence, recurrenceUntil: recurrence ? prev.recurrenceUntil : '',
    }))
    setErrors((prev) => ({ ...prev, recurrenceUntil: undefined }))
  }

  const submit = async (): Promise<void> => {
    const fieldErrors = validate(data)
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors)
      return
    }
    setStatus('loading')
    setErrorDetail(null)
    try {
      // Events used to be posted at Vienna centre regardless of address, which
      // made distanceKm and the radius filter meaningless for every one of them.
      const { lat, lng } = await geocodeAddress(data.address.trim(), data.district.trim())
      const res = await fetch(`${API_BASE}/api/v1/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: data.title.trim(),
          categories: data.categories.map((c) => CATEGORY_TO_ENUM[c]),
          languages: data.languages.map((l) => LANGUAGE_TO_ENUM[l]),
          address: data.address.trim(),
          district: data.district.trim(),
          startTime: toInstant(data.startTime),
          endTime: data.endTime ? toInstant(data.endTime) : null,
          startPrayer: data.startPrayer ? PRAYER_TO_ENUM[data.startPrayer] : null,
          recurrence: data.recurrence ? RECURRENCE_TO_ENUM[data.recurrence] : null,
          recurrenceUntil: data.recurrence && data.recurrenceUntil ? data.recurrenceUntil : null,
          description: data.description.trim() || null,
          organizer: data.organizer.trim() || null,
          isFree: data.isFree,
          priceCents: data.isFree ? null : priceToCents(data.price),
          // "from" needs an amount to qualify, so it never travels on its own.
          priceFrom: !data.isFree && priceToCents(data.price) !== null && data.priceFrom,
          registrationUrl: toSafeHttpUrl(data.registrationUrl) ?? null,
          requiresRegistration: data.requiresRegistration,
          audience: data.audience ? AUDIENCE_TO_ENUM[data.audience] : null,
          latitude: lat,
          longitude: lng,
        }),
      })
      if (!res.ok) {
        setErrorDetail(await apiErrorMessage(res))
        setStatus('error')
        return
      }
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }

  return {
    data, errors, status, errorDetail, update, selectStartPrayer, selectRecurrence, submit,
  }
}
