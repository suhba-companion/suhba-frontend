import { describe, it, expect, beforeEach } from 'vitest'
import i18n from '../i18n'
import { formatEventPrice } from './eventPrice'
import type { Event } from '../types'

const t = i18n.t.bind(i18n)

function event(overrides: Partial<Event> = {}): Event {
  return {
    id: '1',
    title: 'Fachtagung',
    address: 'Kardinal-König-Platz 3, 1130 Wien',
    district: '1130 Wien',
    lat: 48.1778526,
    lng: 16.2831959,
    startTime: '2027-03-20T08:00:00Z',
    categories: ['Vortrag'],
    isFree: false,
    priceFrom: false,
    requiresRegistration: true,
    languages: [],
    ...overrides,
  }
}

describe('formatEventPrice', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('de')
  })

  it('shows nothing for a free event, which has its own chip', () => {
    expect(formatEventPrice(event({ isFree: true }), t)).toBeUndefined()
  })

  it('shows nothing when no price is known, rather than inventing one', () => {
    expect(formatEventPrice(event(), t)).toBeUndefined()
  })

  // Austria writes the euro sign before the amount, which is also how the venues'
  // own ticket pages print it ("€ 139,00"), so de-AT is left to do exactly that.
  it('drops the cents on a whole euro amount', () => {
    expect(formatEventPrice(event({ priceCents: 13900 }), t)).toBe('€\u00a0139')
  })

  it('keeps the cents when the amount has them', () => {
    expect(formatEventPrice(event({ priceCents: 1250 }), t)).toBe('€\u00a012,50')
  })

  it('marks the cheapest of several tiers as a "from" price', () => {
    expect(formatEventPrice(event({ priceCents: 9900, priceFrom: true }), t)).toBe('ab €\u00a099')
  })

  it('writes the amount the English way once the language changes', async () => {
    await i18n.changeLanguage('en')
    expect(formatEventPrice(event({ priceCents: 9900, priceFrom: true }), t)).toBe('from €99')
  })

  it('shows a free event nothing even when a price somehow rode along', () => {
    expect(formatEventPrice(event({ isFree: true, priceCents: 9900 }), t)).toBeUndefined()
  })
})
