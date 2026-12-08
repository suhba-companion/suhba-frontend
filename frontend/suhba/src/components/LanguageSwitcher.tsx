import { useTranslation } from 'react-i18next'
import { changeLanguage, SUPPORTED_LANGUAGES, type Language } from '../i18n'

/**
 * Both languages are always spelled out rather than hidden behind a globe icon or a
 * flag: a reader who cannot read the current language cannot read a tooltip either,
 * and a flag names a country, not a language.
 */
const LABELS: Record<Language, string> = {
  de: 'Deutsch',
  en: 'English',
}

const SHORT_LABELS: Record<Language, string> = {
  de: 'DE',
  en: 'EN',
}

interface LanguageSwitcherProps {
  variant?: 'light' | 'dark'
}

export function LanguageSwitcher({ variant = 'light' }: LanguageSwitcherProps): JSX.Element {
  const { t, i18n } = useTranslation()
  const current = (i18n.resolvedLanguage ?? 'de') as Language
  const isDark = variant === 'dark'

  return (
    <div
      role="group"
      aria-label={t('language.label')}
      className={[
        'inline-flex items-center gap-0.5 p-0.5 rounded-card border',
        isDark ? 'border-white/20 bg-white/10' : 'border-divider bg-sage-tint/40',
      ].join(' ')}
    >
      {SUPPORTED_LANGUAGES.map((lng) => {
        const isActive = lng === current
        return (
          <button
            key={lng}
            type="button"
            lang={lng}
            aria-pressed={isActive}
            aria-label={t('language.switchTo', { language: LABELS[lng] })}
            onClick={() => changeLanguage(lng)}
            className={[
              'px-2.5 py-1 text-xs font-medium rounded-md transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage',
              isActive
                ? isDark
                  ? 'bg-white/25 text-cream-card'
                  : 'bg-cream-card text-text-dark shadow-sm'
                : isDark
                  ? 'text-cream-card/70 hover:text-cream-card'
                  : 'text-text-muted hover:text-text-dark',
            ].join(' ')}
          >
            {SHORT_LABELS[lng]}
          </button>
        )
      })}
    </div>
  )
}
