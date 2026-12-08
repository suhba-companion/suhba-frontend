import { useTranslation } from 'react-i18next'
import { X } from '@phosphor-icons/react'
import { FormField } from './FormField'
import type { EventCategory } from '../../types'

const CATEGORIES: EventCategory[] = [
  'Gebet', 'Vortrag', 'Kurs', 'Workshop', 'Community', 'Jugend', 'Sport', 'Spende',
  'Neue Muslime',
  'Sonstige',
]

const SELECT_CLASS =
  'w-full bg-cream-card border border-divider rounded-card px-3 py-2.5 text-sm text-text-dark outline-none focus:border-sage-light'

interface EventCategoryPickerProps {
  value: EventCategory[]
  error?: string
  onChange: (next: EventCategory[]) => void
}

/** Mehrfachauswahl: das Gewählte steht als Chip-Reihe über der Liste der Reste. */
export function EventCategoryPicker({ value, error, onChange }: EventCategoryPickerProps): JSX.Element {
  const { t } = useTranslation()
  const remaining = CATEGORIES.filter((c) => !value.includes(c))

  return (
    <FormField label={t('submit.event.categoryLabel')} error={error}>
      <div className="space-y-2">
        {value.length > 0 && (
          <ul className="flex flex-wrap gap-2 list-none m-0 p-0">
            {value.map((category) => (
              <li
                key={category}
                className="inline-flex items-center gap-1 bg-primary text-cream-card rounded-pill pl-3 pr-1.5 py-1 text-xs font-medium"
              >
                {category}
                <button
                  type="button"
                  onClick={() => onChange(value.filter((c) => c !== category))}
                  aria-label={t('submit.event.categoryRemove', { category })}
                  className="p-0.5 rounded-full hover:bg-white/20 active:bg-white/20 transition-colors"
                >
                  <X size={11} weight="bold" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {remaining.length > 0 && (
          <select
            value=""
            onChange={(e) => onChange([...value, e.target.value as EventCategory])}
            className={SELECT_CLASS}
          >
            <option value="">{t('submit.event.categoryPlaceholder')}</option>
            {remaining.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}
      </div>
    </FormField>
  )
}
