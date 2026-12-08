import { useTranslation } from 'react-i18next'
import { FormField } from './FormField'
import type { UseSubmitEventReturn } from './useSubmitEvent'
import type { EventRecurrence, PrayerName } from '../../types'

const INPUT_CLASS =
  'w-full bg-cream-card border border-divider rounded-card px-3 py-2.5 text-sm text-text-dark placeholder:text-text-muted outline-none focus:border-sage-light'
const SELECT_CLASS =
  'w-full bg-cream-card border border-divider rounded-card px-3 py-2.5 text-sm text-text-dark outline-none focus:border-sage-light'

const PRAYERS: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']

// '' is a one-off event, which stays the default: most submissions are a single date.
const RECURRENCES: { value: EventRecurrence | ''; labelKey: string }[] = [
  { value: '',                labelKey: 'submit.event.recurrenceNone' },
  { value: 'Wöchentlich',     labelKey: 'submit.event.recurrenceWeekly' },
  { value: 'Zweiwöchentlich', labelKey: 'submit.event.recurrenceBiweekly' },
  { value: 'Monatlich',       labelKey: 'submit.event.recurrenceMonthly' },
]

// A date-only pick is stored at local noon so the day survives any timezone shift.
const NOON = 'T12:00'

type TimingForm = Pick<
  UseSubmitEventReturn,
  'data' | 'errors' | 'update' | 'selectStartPrayer' | 'selectRecurrence'
>

interface EventTimingFieldsProps {
  form: TimingForm
}

export function EventTimingFields({ form }: EventTimingFieldsProps): JSX.Element {
  const { t } = useTranslation()
  const { data, errors, update, selectStartPrayer, selectRecurrence } = form
  const startsAfterPrayer = data.startPrayer !== ''
  const repeats = data.recurrence !== ''

  return (
    <>
      <FormField label={t('submit.event.startTimeLabel')} error={errors.startTime}>
        <div className="space-y-2">
          <select
            value={data.startPrayer}
            onChange={(e) => selectStartPrayer(e.target.value as PrayerName | '')}
            aria-label={t('submit.event.startKindLabel')}
            className={SELECT_CLASS}
          >
            <option value="">{t('submit.event.startKindTime')}</option>
            {PRAYERS.map((prayer) => (
              <option key={prayer} value={prayer}>{t('events.afterPrayer', { prayer })}</option>
            ))}
          </select>
          {startsAfterPrayer ? (
            <input
              type="date"
              value={data.startTime.slice(0, 10)}
              onChange={(e) => update('startTime', e.target.value ? `${e.target.value}${NOON}` : '')}
              aria-label={t('submit.event.startDateLabel')}
              className={INPUT_CLASS}
            />
          ) : (
            <input
              type="datetime-local"
              value={data.startTime}
              onChange={(e) => update('startTime', e.target.value)}
              aria-label={t('submit.event.startTimeLabel')}
              className={INPUT_CLASS}
            />
          )}
        </div>
      </FormField>

      {!startsAfterPrayer && (
        <FormField label={t('submit.event.endTimeLabel')}>
          <input
            type="datetime-local"
            value={data.endTime}
            onChange={(e) => update('endTime', e.target.value)}
            className={INPUT_CLASS}
          />
        </FormField>
      )}

      <FormField label={t('submit.event.recurrenceLabel')}>
        <div className="space-y-2">
          <select
            value={data.recurrence}
            onChange={(e) => selectRecurrence(e.target.value as EventRecurrence | '')}
            className={SELECT_CLASS}
          >
            {RECURRENCES.map(({ value, labelKey }) => (
              <option key={value} value={value}>{t(labelKey)}</option>
            ))}
          </select>
          {repeats && (
            <p className="text-xs text-text-muted m-0">{t('submit.event.recurrenceHint')}</p>
          )}
        </div>
      </FormField>

      {repeats && (
        <FormField label={t('submit.event.recurrenceUntilLabel')} error={errors.recurrenceUntil}>
          <input
            type="date"
            value={data.recurrenceUntil}
            onChange={(e) => update('recurrenceUntil', e.target.value)}
            className={INPUT_CLASS}
          />
        </FormField>
      )}
    </>
  )
}
