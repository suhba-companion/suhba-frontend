import type { EventLanguage } from '../../types'

// Order matters: this is the order the filter pills and the form options render in.
export const LANGUAGE_OPTIONS: readonly EventLanguage[] = ['Deutsch', 'Englisch', 'Arabisch']

export const LANGUAGE_LABEL_KEYS: Record<EventLanguage, string> = {
  Deutsch:  'events.languageGerman',
  Englisch: 'events.languageEnglish',
  Arabisch: 'events.languageArabic',
}
