import type { TFunction } from 'i18next'
import { dateLocale } from './dateLocale'
import type { Event } from '../types'

const CENTS_PER_EURO = 100

type EventPrice = Pick<Event, 'isFree' | 'priceCents' | 'priceFrom'>

/**
 * The amount alone, formatted the way the displayed language writes money. de-AT puts
 * the sign first ("€ 139"), which is how Viennese venues print it on their own ticket
 * pages; en-GB writes "€139". Whole euro amounts drop the cents, because a flyer that
 * says "€ 139" should not turn into "€ 139,00" on the card.
 */
function formatAmount(cents: number): string {
  return new Intl.NumberFormat(dateLocale(), {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % CENTS_PER_EURO === 0 ? 0 : 2,
  }).format(cents / CENTS_PER_EURO)
}

/**
 * The text for the price chip, or undefined when there is no chip to show.
 *
 * A free event is already covered by its own "Kostenlos" chip, and an event whose
 * announcement named no price gets nothing: silence is honest, an invented "0 €"
 * or "Preis unbekannt" is not. When the stored amount is the cheapest of several
 * tiers, it reads "ab 99 €" so the chip never promises the lowest tier to everyone.
 */
export function formatEventPrice(event: EventPrice, t: TFunction): string | undefined {
  if (event.isFree || event.priceCents === undefined) return undefined
  const amount = formatAmount(event.priceCents)
  return event.priceFrom ? t('events.priceFrom', { price: amount }) : amount
}
