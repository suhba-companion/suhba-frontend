import { useState } from 'react'
import i18next from 'i18next'
import { MAX_LENGTH, lengthError, apiErrorMessage } from '@utils/submitValidation'
import { geocodeAddress } from '@utils/geocode'
import type { SpotType } from '../../types'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'


interface SpotFormData {
  name: string
  type: SpotType | ''
  address: string
  district: string
  juma: boolean
  jumaTime: string
  wudu: boolean
  sisters: boolean
  parking: boolean
  openingHours: string
  note: string
}

type SpotFormErrors = Partial<Record<keyof SpotFormData, string>>
type SubmitStatus = 'idle' | 'loading' | 'success' | 'error'

interface UseSubmitSpotReturn {
  data: SpotFormData
  errors: SpotFormErrors
  status: SubmitStatus
  /** Die Begründung des Servers, wenn er die Einreichung abgelehnt hat. */
  errorDetail: string | null
  update: <K extends keyof SpotFormData>(field: K, value: SpotFormData[K]) => void
  submit: () => Promise<void>
}

const INITIAL_DATA: SpotFormData = {
  name: '',
  type: '',
  address: '',
  district: '',
  juma: false,
  jumaTime: '',
  wudu: false,
  sisters: false,
  parking: false,
  openingHours: '',
  note: '',
}

const TYPE_MAP: Record<SpotType, string> = {
  Moschee: 'MOSQUE',
  Gebetsort: 'MUSALLA',
  Sonstige: 'OTHER',
}

function validate(data: SpotFormData): SpotFormErrors {
  const errors: SpotFormErrors = {}
  // Nur setzen, wenn es eine Meldung gibt: ein Schlüssel mit `undefined` zählt in
  // `Object.keys` mit und würde das Absenden stumm blockieren.
  const capped = (field: keyof SpotFormErrors, value: string, max: number): void => {
    const message = lengthError(value, max)
    if (message) errors[field] = message
  }
  if (!data.name.trim()) errors.name = i18next.t('submit.spot.nameRequired')
  else capped('name', data.name, MAX_LENGTH.name)
  if (!data.type) errors.type = i18next.t('submit.spot.typeRequired')
  if (!data.address.trim()) errors.address = i18next.t('submit.spot.addressRequired')
  else capped('address', data.address, MAX_LENGTH.address)
  if (!data.district.trim()) errors.district = i18next.t('submit.spot.districtRequired')
  else capped('district', data.district, MAX_LENGTH.district)
  // Spiegelt die @Size-Grenzen des Backends, damit ein zu langer Text am Feld landet
  // statt als nichtssagendes 400 nach dem Absenden.
  capped('note', data.note, MAX_LENGTH.placeDescription)
  capped('openingHours', data.openingHours, MAX_LENGTH.openingHours)
  capped('jumaTime', data.jumaTime, MAX_LENGTH.jumaTime)
  return errors
}

export function useSubmitSpot(): UseSubmitSpotReturn {
  const [data, setData] = useState<SpotFormData>(INITIAL_DATA)
  const [errors, setErrors] = useState<SpotFormErrors>({})
  const [status, setStatus] = useState<SubmitStatus>('idle')
  const [errorDetail, setErrorDetail] = useState<string | null>(null)

  const update = <K extends keyof SpotFormData>(field: K, value: SpotFormData[K]): void => {
    setData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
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
      const { lat, lng } = await geocodeAddress(data.address.trim(), data.district.trim())
      const res = await fetch(`${API_BASE}/api/v1/prayer-spots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name.trim(),
          description: data.note.trim() || null,
          address: data.address.trim(),
          district: data.district.trim(),
          latitude: lat,
          longitude: lng,
          type: TYPE_MAP[data.type as SpotType],
          wuduAvailable: data.wudu,
          sistanAvailable: data.sisters,
          fridayPrayer: data.juma,
          jumaTime: data.juma && data.jumaTime.trim() ? data.jumaTime.trim() : null,
          parking: data.parking,
          openingHours: data.openingHours.trim() || null,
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

  return { data, errors, status, errorDetail, update, submit }
}
