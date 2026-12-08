import { useTranslation } from 'react-i18next'
import type { EventFilter } from './useEvents'
import type { EventAudience, EventCategory, EventLanguage } from '../../types'
import { AUDIENCE_OPTIONS, AUDIENCE_LABEL_KEYS } from './audience'
import { LANGUAGE_OPTIONS, LANGUAGE_LABEL_KEYS } from './language'

const TIME_OPTIONS: { value: EventFilter; labelKey: string }[] = [
  { value: 'Alle',          labelKey: 'events.filterAll' },
  { value: 'Heute',         labelKey: 'events.filterToday' },
  { value: 'Diese Woche',   labelKey: 'events.filterThisWeek' },
]

const CATEGORY_OPTIONS: EventCategory[] = [
  'Gebet', 'Vortrag', 'Kurs', 'Workshop', 'Community', 'Jugend', 'Sport', 'Spende',
  'Neue Muslime',
]

interface EventsFilterProps {
  activeFilter: EventFilter
  onSetFilter: (f: EventFilter) => void
  activeAudience: EventAudience | null
  onSetAudience: (a: EventAudience | null) => void
  activeLanguage: EventLanguage | null
  onSetLanguage: (l: EventLanguage | null) => void
  onReset: () => void
  onApply: () => void
}

const PILL_BASE = 'px-3 py-1 rounded-full text-xs font-medium transition-colors'
const PILL_ACTIVE = 'bg-moss text-cream-card'
const PILL_INACTIVE = 'bg-cream-card border border-divider text-text-muted hover:text-text-dark'

export function EventsFilter({
  activeFilter, onSetFilter, activeAudience, onSetAudience,
  activeLanguage, onSetLanguage, onReset, onApply,
}: EventsFilterProps): JSX.Element {
  const { t } = useTranslation()

  return (
    <div className="bg-cream-card border border-divider rounded-card p-4 space-y-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.1em] text-text-muted font-medium mb-2">
          {t('events.filter_.time')}
        </p>
        <div className="flex flex-wrap gap-2">
          {TIME_OPTIONS.map(({ value, labelKey }) => (
            <button
              key={value}
              type="button"
              onClick={() => onSetFilter(value)}
              className={`${PILL_BASE} ${activeFilter === value ? PILL_ACTIVE : PILL_INACTIVE}`}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-[0.1em] text-text-muted font-medium mb-2">
          {t('events.filter_.category')}
        </p>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_OPTIONS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSetFilter(cat)}
              className={`${PILL_BASE} ${activeFilter === cat ? PILL_ACTIVE : PILL_INACTIVE}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-[0.1em] text-text-muted font-medium mb-2">
          {t('events.filter_.audience')}
        </p>
        <div className="flex flex-wrap gap-2">
          {AUDIENCE_OPTIONS.map((audience) => (
            <button
              key={audience}
              type="button"
              aria-pressed={activeAudience === audience}
              onClick={() => onSetAudience(activeAudience === audience ? null : audience)}
              className={`${PILL_BASE} ${activeAudience === audience ? PILL_ACTIVE : PILL_INACTIVE}`}
            >
              {t(AUDIENCE_LABEL_KEYS[audience])}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-[0.1em] text-text-muted font-medium mb-2">
          {t('events.filter_.language')}
        </p>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_OPTIONS.map((language) => (
            <button
              key={language}
              type="button"
              aria-pressed={activeLanguage === language}
              onClick={() => onSetLanguage(activeLanguage === language ? null : language)}
              className={`${PILL_BASE} ${activeLanguage === language ? PILL_ACTIVE : PILL_INACTIVE}`}
            >
              {t(LANGUAGE_LABEL_KEYS[language])}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onReset}
          className="flex-1 py-2 text-xs font-medium text-text-muted border border-divider rounded-full hover:bg-selected hover:text-cream-card hover:border-selected transition-colors"
        >
          {t('events.filter_.reset')}
        </button>
        <button
          type="button"
          onClick={onApply}
          className="flex-1 py-2 text-xs font-medium bg-moss text-cream-card rounded-full hover:bg-selected transition-colors"
        >
          {t('events.filter_.apply')}
        </button>
      </div>
    </div>
  )
}
