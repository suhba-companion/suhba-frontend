import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import de from './locales/de.json'

// `lng` is hardcoded and no language detector runs, so this file needs no change
// from the web's copy.
i18n.use(initReactI18next).init({
  lng: 'de',
  fallbackLng: 'de',
  resources: { de: { translation: de } },
  interpolation: { escapeValue: false },
  // i18next's default for a missing key is to render the key itself, so a typo would
  // put `events.detail.shareLabel` on screen — an English-looking dotted identifier in
  // a German-only app, and exactly the sort of string a reviewer screenshots. Every key
  // currently resolves; this is insurance for the one that eventually will not.
  parseMissingKeyHandler: (key: string) => key.split('.').pop() ?? key,
})

export default i18n
