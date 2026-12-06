import type { Dhikr } from '../../types'

export interface LocalizedDhikr {
  title: string
  text: string
  when?: string
  grading?: string
  hadith?: string
  note?: string
}

/**
 * Falls back to German field by field rather than all-or-nothing: an entry whose
 * meaning is translated but whose virtue note is not should still read in English
 * where it can, and a half-translated card is better than a German one.
 */
export function localizeDhikr(dhikr: Dhikr, language: string): LocalizedDhikr {
  if (!language.startsWith('en')) {
    return {
      title: dhikr.title,
      text: dhikr.de,
      when: dhikr.when,
      grading: dhikr.grading,
      hadith: dhikr.hadith,
      note: dhikr.note,
    }
  }
  return {
    title: dhikr.titleEn ?? dhikr.title,
    text: dhikr.en ?? dhikr.de,
    when: dhikr.whenEn ?? dhikr.when,
    grading: dhikr.gradingEn ?? dhikr.grading,
    hadith: dhikr.hadithEn ?? dhikr.hadith,
    note: dhikr.noteEn ?? dhikr.note,
  }
}
