import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import de from './locales/de.json'
import en from './locales/en.json'

export const SUPPORTED_LANGUAGES = ['de', 'en'] as const
export type Language = (typeof SUPPORTED_LANGUAGES)[number]

const STORAGE_KEY = 'suhba.language'

function isSupported(value: string | null | undefined): value is Language {
  return SUPPORTED_LANGUAGES.includes(value as Language)
}

/**
 * German stays the default: Suhba is a Vienna app and an unrecognised language
 * is far more likely to be a German speaker's exotic browser setting than a
 * reader who would be better served by English.
 */
function detectLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (isSupported(stored)) return stored
  } catch {
    // Private mode or blocked storage — fall through to the browser's own setting.
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag?.split('-')[0]
    if (isSupported(base)) return base
  }
  return 'de'
}

i18n.use(initReactI18next).init({
  lng: detectLanguage(),
  fallbackLng: 'de',
  supportedLngs: SUPPORTED_LANGUAGES,
  resources: {
    de: { translation: de },
    en: { translation: en },
  },
  interpolation: { escapeValue: false },
})

/** Screen readers and the browser's own translation prompt both read this. */
function syncDocumentLanguage(lng: string): void {
  document.documentElement.lang = lng
}

syncDocumentLanguage(i18n.resolvedLanguage ?? 'de')
i18n.on('languageChanged', syncDocumentLanguage)

export function changeLanguage(lng: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, lng)
  } catch {
    // Not being able to remember the choice is no reason to refuse it.
  }
  void i18n.changeLanguage(lng)
}

export default i18n
