import { useTranslation } from 'react-i18next'
import { FormField } from './FormField'
import { LANGUAGE_OPTIONS, LANGUAGE_LABEL_KEYS } from '../events/language'
import type { EventFieldsForm } from './useSubmitEvent'
import type { EventAudience, EventLanguage } from '../../types'

const SELECT_CLASS =
  'w-full bg-cream-card border border-divider rounded-card px-3 py-2.5 text-sm text-text-dark outline-none focus:border-sage-light'

// '' is "open to everyone". A select keeps the three choices mutually exclusive,
// so an event can never be marked sisters-only and brothers-only at once.
const AUDIENCES: { value: EventAudience | ''; labelKey: string }[] = [
  { value: '',               labelKey: 'submit.event.audienceAll' },
  { value: 'Nur Schwestern', labelKey: 'submit.event.audienceSisters' },
  { value: 'Nur Brüder',     labelKey: 'submit.event.audienceBrothers' },
]

interface EventAudienceFieldsProps {
  form: EventFieldsForm
}

export function EventAudienceFields({ form }: EventAudienceFieldsProps): JSX.Element {
  const { t } = useTranslation()
  const { data, update } = form

  return (
    <>
      <FormField label={t('submit.event.audienceLabel')}>
        <select
          value={data.audience}
          onChange={(e) => update('audience', e.target.value as EventAudience | '')}
          className={SELECT_CLASS}
        >
          {AUDIENCES.map(({ value, labelKey }) => (
            <option key={value} value={value}>{t(labelKey)}</option>
          ))}
        </select>
      </FormField>

      {/* The three are not mutually exclusive: a lecture held in Arabic with German
          translation is both, so these toggle instead of replacing each other.
          Nothing picked means the announcement did not state a language. */}
      <FormField label={t('submit.event.languageLabel')}>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_OPTIONS.map((language) => {
            const active = data.languages.includes(language)
            return (
              <button
                key={language}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  update(
                    'languages',
                    active
                      ? data.languages.filter((l: EventLanguage) => l !== language)
                      : [...data.languages, language],
                  )}
                className={`px-3 py-1.5 rounded-pill text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-primary text-cream-card border-primary'
                    : 'bg-cream-card text-text-muted border-sage-light hover:border-sage'
                }`}
              >
                {t(LANGUAGE_LABEL_KEYS[language])}
              </button>
            )
          })}
        </div>
      </FormField>
    </>
  )
}
