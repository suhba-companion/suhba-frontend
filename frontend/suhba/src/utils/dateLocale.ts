import i18n from '../i18n'

/**
 * Suhba is a Vienna app, so even its English readers expect Austrian conventions:
 * a 24-hour clock and day-before-month dates. en-GB gives both; en-US would print
 * "6:30 PM" and "Dec 6", which reads wrong next to a flyer from a Viennese mosque.
 */
const DATE_LOCALES: Record<string, string> = {
  de: 'de-AT',
  en: 'en-GB',
}

/** The BCP-47 tag to hand to Intl for the language currently displayed. */
export function dateLocale(): string {
  const lang = i18n.resolvedLanguage ?? i18n.language ?? 'de'
  return DATE_LOCALES[lang.split('-')[0]] ?? 'de-AT'
}

const EN_ORDINAL_SUFFIX: Record<string, string> = { one: 'st', two: 'nd', few: 'rd', other: 'th' }

/**
 * German writes the day of a monthly series as a bare "6" and lets the template
 * supply the dot; English needs "6th" to read as a date at all, so the ordinal
 * is built here rather than being baked into the translation string.
 */
export function formatDayOfMonth(date: Date, timeZone: string): string {
  const day = date.toLocaleDateString(dateLocale(), { day: 'numeric', timeZone })
  if (!dateLocale().startsWith('en')) return day
  const rule = new Intl.PluralRules('en', { type: 'ordinal' }).select(Number(day))
  return `${day}${EN_ORDINAL_SUFFIX[rule] ?? 'th'}`
}
