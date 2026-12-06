import { describe, it, expect } from 'vitest'
import { localizeDhikr } from './localizeDhikr'
import type { Dhikr } from '../../types'

const FULL: Dhikr = {
  id: 'x-1',
  title: 'Tasbīḥ',
  ar: 'سُبْحَانَ اللّٰهِ',
  latin: 'Subḥānallāh',
  de: 'Gepriesen sei Allah.',
  count: '33×',
  when: '33x nach jedem Pflichtgebet',
  source: 'Muslim 597',
  grading: 'Sahih',
  note: 'Eine Tugend.',
  titleEn: 'Tasbih',
  en: 'Glory be to Allah.',
  whenEn: '33x after every obligatory prayer',
  gradingEn: 'Sahih',
  noteEn: 'A virtue.',
}

describe('localizeDhikr', () => {
  it('returns the German fields for German', () => {
    expect(localizeDhikr(FULL, 'de')).toEqual({
      title: 'Tasbīḥ',
      text: 'Gepriesen sei Allah.',
      when: '33x nach jedem Pflichtgebet',
      grading: 'Sahih',
      note: 'Eine Tugend.',
    })
  })

  it('returns the English fields for English', () => {
    expect(localizeDhikr(FULL, 'en')).toEqual({
      title: 'Tasbih',
      text: 'Glory be to Allah.',
      when: '33x after every obligatory prayer',
      grading: 'Sahih',
      note: 'A virtue.',
    })
  })

  it('treats a regional tag like en-GB as English', () => {
    expect(localizeDhikr(FULL, 'en-GB').text).toBe('Glory be to Allah.')
  })

  it('falls back field by field when only some English is present', () => {
    const partial: Dhikr = { ...FULL, noteEn: undefined, titleEn: undefined }
    const out = localizeDhikr(partial, 'en')
    expect(out.text).toBe('Glory be to Allah.')
    expect(out.note).toBe('Eine Tugend.')
    expect(out.title).toBe('Tasbīḥ')
  })

  it('keeps an absent note absent rather than inventing one', () => {
    const noNote: Dhikr = { ...FULL, note: undefined, noteEn: undefined }
    expect(localizeDhikr(noNote, 'en').note).toBeUndefined()
    expect(localizeDhikr(noNote, 'de').note).toBeUndefined()
  })
})
