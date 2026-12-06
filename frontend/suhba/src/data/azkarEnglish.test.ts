import { describe, it, expect } from 'vitest'
import { AZKAR_SABAH } from './azkarSabah'
import { AZKAR_MASA } from './azkarMasa'
import { DHIKR_LIST } from './dhikr'
import type { Dhikr } from '../types'

const ALL: readonly (readonly [string, readonly Dhikr[]])[] = [
  ['azkarSabah', AZKAR_SABAH],
  ['azkarMasa', AZKAR_MASA],
  ['dhikr', DHIKR_LIST],
]

describe.each(ALL)('%s English content', (_name, entries) => {
  it('gives every entry an English meaning, title, timing and grading', () => {
    for (const entry of entries) {
      expect(entry.en, entry.id).toBeTruthy()
      expect(entry.titleEn, entry.id).toBeTruthy()
      expect(entry.whenEn, entry.id).toBeTruthy()
      expect(entry.gradingEn === undefined, entry.id).toBe(entry.grading === undefined)
      if (entry.grading !== undefined) expect(entry.gradingEn, entry.id).toBeTruthy()
    }
  })

  it('translates the note wherever there is a German one', () => {
    for (const entry of entries) {
      if (entry.note !== undefined) expect(entry.noteEn, entry.id).toBeTruthy()
    }
  })

  it('translates the hadith wherever there is a German one', () => {
    for (const entry of entries) {
      if (entry.hadith !== undefined) expect(entry.hadithEn, entry.id).toBeTruthy()
    }
  })

  // A copied German string is the failure mode the importer cannot catch: it
  // typechecks, it renders, and it simply leaves the reader with German.
  it('does not leave German text in an English field', () => {
    const german = /\b(und|nicht|Gepriesen|Allahs|außer|Übel|Zuflucht|morgens|abends)\b/
    for (const entry of entries) {
      expect(german.test(entry.en ?? ''), `${entry.id} en`).toBe(false)
      expect(german.test(entry.whenEn ?? ''), `${entry.id} whenEn`).toBe(false)
      expect(german.test(entry.hadithEn ?? ''), `${entry.id} hadithEn`).toBe(false)
    }
  })
})
