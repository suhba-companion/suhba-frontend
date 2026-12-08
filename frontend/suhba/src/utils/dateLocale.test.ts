import { describe, it, expect, afterEach } from 'vitest'
import { dateLocale, formatDayOfMonth } from './dateLocale'
import i18n from '../i18n'

afterEach(async () => {
  await i18n.changeLanguage('de')
})

const VIENNA = 'Europe/Vienna'
const SIXTH = new Date('2026-12-06T10:00:00Z')

describe('dateLocale', () => {
  it('uses Austrian conventions for German', () => {
    expect(dateLocale()).toBe('de-AT')
  })

  it('uses en-GB for English, so the clock stays 24-hour', async () => {
    await i18n.changeLanguage('en')
    expect(dateLocale()).toBe('en-GB')
    expect(SIXTH.toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit', timeZone: VIENNA }))
      .toBe('11:00')
  })

  it('falls back to Austrian for a language it does not know', async () => {
    await i18n.changeLanguage('fr')
    expect(dateLocale()).toBe('de-AT')
  })
})

describe('formatDayOfMonth', () => {
  it('gives a bare number in German, because the template adds the dot', () => {
    expect(formatDayOfMonth(SIXTH, VIENNA)).toBe('6')
  })

  it('gives an English ordinal', async () => {
    await i18n.changeLanguage('en')
    expect(formatDayOfMonth(SIXTH, VIENNA)).toBe('6th')
    expect(formatDayOfMonth(new Date('2026-12-01T10:00:00Z'), VIENNA)).toBe('1st')
    expect(formatDayOfMonth(new Date('2026-12-02T10:00:00Z'), VIENNA)).toBe('2nd')
    expect(formatDayOfMonth(new Date('2026-12-03T10:00:00Z'), VIENNA)).toBe('3rd')
    expect(formatDayOfMonth(new Date('2026-12-11T10:00:00Z'), VIENNA)).toBe('11th')
    expect(formatDayOfMonth(new Date('2026-12-22T10:00:00Z'), VIENNA)).toBe('22nd')
  })
})
