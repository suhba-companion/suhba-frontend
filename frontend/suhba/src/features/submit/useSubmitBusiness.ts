import { useState } from 'react'
import i18next from 'i18next'
import { MAX_LENGTH, lengthError, apiErrorMessage } from '@utils/submitValidation'
import { toSafeHttpUrl } from '@utils/url'
import { geocodeAddress } from '@utils/geocode'
import type { BusinessType, CertStatus } from '../../types'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'


interface BusinessFormData {
  name: string
  type: BusinessType | ''
  address: string
  district: string
  certStatus: CertStatus | ''
  openingHours: string
  phone: string
  website: string
  note: string
}

type BusinessFormErrors = Partial<Record<keyof BusinessFormData, string>>
type SubmitStatus = 'idle' | 'loading' | 'success' | 'error'

interface UseSubmitBusinessReturn {
  data: BusinessFormData
  errors: BusinessFormErrors
  status: SubmitStatus
  /** Die Begründung des Servers, wenn er die Einreichung abgelehnt hat. */
  errorDetail: string | null
  update: <K extends keyof BusinessFormData>(field: K, value: BusinessFormData[K]) => void
  submit: () => Promise<void>
}

const INITIAL_DATA: BusinessFormData = {
  name: '',
  type: '',
  address: '',
  district: '',
  certStatus: '',
  openingHours: '',
  phone: '',
  website: '',
  note: '',
}

const CATEGORY_MAP: Record<BusinessType, string> = {
  Restaurant: 'RESTAURANT',
  Café: 'CAFE',
  Metzgerei: 'BUTCHER',
  Lebensmittel: 'GROCERY',
  Sonstige: 'OTHER',
}

const CERT_MAP: Record<CertStatus, { certified: boolean; certificationBody: string | null }> = {
  'HMA-Zertifiziert': { certified: true, certificationBody: 'HMA' },
  'Selbst-zertifiziert': { certified: false, certificationBody: null },
  'Muslim-Owned': { certified: false, certificationBody: 'Muslim-Owned' },
}

function validate(data: BusinessFormData): BusinessFormErrors {
  const errors: BusinessFormErrors = {}
  // Nur setzen, wenn es eine Meldung gibt: ein Schlüssel mit `undefined` zählt in
  // `Object.keys` mit und würde das Absenden stumm blockieren.
  const capped = (field: keyof BusinessFormErrors, value: string, max: number): void => {
    const message = lengthError(value, max)
    if (message) errors[field] = message
  }
  if (!data.name.trim()) errors.name = i18next.t('submit.business.nameRequired')
  else capped('name', data.name, MAX_LENGTH.name)
  if (!data.type) errors.type = i18next.t('submit.business.typeRequired')
  if (!data.address.trim()) errors.address = i18next.t('submit.business.addressRequired')
  else capped('address', data.address, MAX_LENGTH.address)
  if (!data.district.trim()) errors.district = i18next.t('submit.business.districtRequired')
  else capped('district', data.district, MAX_LENGTH.district)
  // Spiegelt die @Size-Grenzen des Backends, damit ein zu langer Text am Feld landet
  // statt als nichtssagendes 400 nach dem Absenden.
  capped('note', data.note, MAX_LENGTH.placeDescription)
  capped('openingHours', data.openingHours, MAX_LENGTH.openingHours)
  capped('phone', data.phone, MAX_LENGTH.phone)
  return errors
}

export function useSubmitBusiness(): UseSubmitBusinessReturn {
  const [data, setData] = useState<BusinessFormData>(INITIAL_DATA)
  const [errors, setErrors] = useState<BusinessFormErrors>({})
  const [status, setStatus] = useState<SubmitStatus>('idle')
  const [errorDetail, setErrorDetail] = useState<string | null>(null)

  const update = <K extends keyof BusinessFormData>(field: K, value: BusinessFormData[K]): void => {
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
      const cert = data.certStatus ? CERT_MAP[data.certStatus as CertStatus] : { certified: false, certificationBody: null }
      const res = await fetch(`${API_BASE}/api/v1/halal-spots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name.trim(),
          description: data.note.trim() || null,
          address: data.address.trim(),
          district: data.district.trim(),
          latitude: lat,
          longitude: lng,
          category: CATEGORY_MAP[data.type as BusinessType],
          certified: cert.certified,
          certificationBody: cert.certificationBody,
          openingHours: data.openingHours.trim() || null,
          phone: data.phone.trim() || null,
          website: toSafeHttpUrl(data.website) ?? null,
          featured: false,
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
