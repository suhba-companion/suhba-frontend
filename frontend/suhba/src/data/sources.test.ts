import { AZKAR_SABAH } from './azkarSabah'
import { AZKAR_MASA } from './azkarMasa'
import { DHIKR_LIST } from './dhikr'
import type { Dhikr } from '../types'

// Nichts kommt ohne vertrauenswürdigen Beleg in die App: jeder Eintrag nennt seine
// Quelle, und der Text steht entweder im Qur'an oder in einem sahih Hadith. Hasan
// reicht nicht, auch nicht als "Hasan / Sahih". Was hier durchfällt, darf niemand
// zu lesen bekommen.
// Der Beleg sitzt in der Quelle, nicht in der Einstufung: ein Qur'an-Vers trägt
// gar keine Einstufung mehr, und wo eine steht, gehört sie zu einem Hadith.
const QURAN_SOURCE = /^Qur'an/
const SAHIH_GRADING = /^Sahih/
const trusted = (e: Dhikr): boolean =>
  QURAN_SOURCE.test(e.source) || (e.grading !== undefined && SAHIH_GRADING.test(e.grading))
// Ein Eintrag ohne arabische Schrift wäre eine Karte, die in der Amiri-Zeile einen
// deutschen Satz zeigt.
const ARABIC = /[؀-ۿ]/

const COLLECTIONS: Array<[string, Dhikr[]]> = [
  ['Azkar Sabah', AZKAR_SABAH],
  ["Azkar Masa'", AZKAR_MASA],
  ['Dhikr', DHIKR_LIST],
]

// Welche Sammlung ein Eintrag trägt, hängt am Zeitpunkt: Morgen und Abend führen
// nur, was die Quelle an diese Tageszeit bindet. Was an keine gebunden ist
// ("100x am Tag", "jederzeit", "nach jedem Pflichtgebet"), steht in der
// Dhikr-Liste, und zwar dort allein, statt zusätzlich morgens und abends.
const MORNING = /morgens|Sonnenaufgang|Fajr/
// Die Nacht beginnt mit dem Maghrib: was die Quelle an die Nacht bindet, liest man
// am Abend, etwa die letzten zwei Verse der Sure al-Baqara.
const EVENING = /abends|Sonnenuntergang|in der Nacht/

describe.each(COLLECTIONS)('%s', (_name, entries) => {
  it('has entries', () => {
    expect(entries.length).toBeGreaterThan(0)
  })

  it('gives every entry its own id', () => {
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length)
  })

  it('names a source for every entry', () => {
    expect(entries.filter((e) => e.source.trim() === '').map((e) => e.title)).toEqual([])
  })

  it('rests on the Qur\'an or a sahih hadith, never on hasan alone', () => {
    const untrusted = entries.filter((e) => !trusted(e))
    expect(untrusted.map((e) => `${e.title}: ${e.source} / ${e.grading}`)).toEqual([])
  })

  // Eine Einstufung ist eine Hadith-Kategorie. Steht sie auf einer Karte, deren
  // Text aus dem Qur'an kommt, betrifft sie die Tugend oder die Überlieferung,
  // nie den Vers selbst — und "Qur'an" als Einstufung ergibt gar keinen Sinn.
  it('never grades the Qur\'an itself', () => {
    const graded = entries.filter((e) => e.grading !== undefined && /Qur'an/.test(e.grading))
    expect(graded.map((e) => `${e.title}: ${e.grading}`)).toEqual([])
  })

  it('shows real Arabic, not a placeholder', () => {
    expect(entries.filter((e) => !ARABIC.test(e.ar)).map((e) => e.title)).toEqual([])
  })

  it('carries no editorial note meant for the curator', () => {
    const editorial = entries.filter((e) => e.note !== undefined && /Mushaf|Nicht im Buch/.test(e.note))
    expect(editorial.map((e) => e.title)).toEqual([])
  })

  // Die Basmala stand schon einmal doppelt da: einmal als eigene Zeile und noch
  // einmal am Anfang des ersten Verses, weil ein unsichtbares BOM den Abgleich
  // scheitern ließ.
  it('repeats no line inside an entry', () => {
    const repeated = entries.filter((e) =>
      [e.ar, e.de].some((text) => {
        const lines = text.split('\n').filter((line) => line.trim().length > 0)
        return lines.some((line, i) => i > 0 && line.startsWith(lines[i - 1]))
      }),
    )
    expect(repeated.map((e) => e.title)).toEqual([])
  })

  // Dieselbe Formel zweimal in einer Liste sieht aus wie ein Anzeigefehler, auch
  // wenn zwei Hadithe sie an zwei Anlässe binden. Dann gehört sie auf eine Karte,
  // die beide nennt.
  it('shows the same formula only once', () => {
    const seen = new Map<string, number>()
    entries.forEach((e) => seen.set(e.ar, (seen.get(e.ar) ?? 0) + 1))
    const twice = entries.filter((e) => (seen.get(e.ar) ?? 0) > 1)
    expect(twice.map((e) => e.title)).toEqual([])
  })

  // Der Hinweis stand einmal für das, was jetzt der Hadith sagt. Beides zusammen
  // hieße: dieselbe Auskunft zweimal untereinander. Neben dem Hadith bleibt nur
  // stehen, wessen Übersetzung auf der Karte zu lesen ist.
  it('keeps a note beside the hadith only for the translation credit', () => {
    const both = entries.filter((e) => e.hadith !== undefined && e.note !== undefined)
    const other = both.filter((e) => !/^(Übersetzung|Translation)/.test(e.note ?? ''))
    expect(other.map((e) => `${e.title}: ${e.note}`)).toEqual([])
  })

  it('leaves no morning/evening variant hint in the text', () => {
    const hints = entries.filter((e) => /\((abends?|morgens?)\s*:/.test(`${e.ar}${e.latin}${e.de}`))
    expect(hints.map((e) => e.title)).toEqual([])
  })
})

describe('Verteilung auf die Sammlungen', () => {
  it('binds every Sabah entry to the morning', () => {
    const off = AZKAR_SABAH.filter((e) => e.when === undefined || !MORNING.test(e.when))
    expect(off.map((e) => `${e.title}: ${e.when}`)).toEqual([])
  })

  it('binds every Masa entry to the evening', () => {
    const off = AZKAR_MASA.filter((e) => e.when === undefined || !EVENING.test(e.when))
    expect(off.map((e) => `${e.title}: ${e.when}`)).toEqual([])
  })

  it('keeps the Dhikr list free of entries bound to a time of day', () => {
    const bound = DHIKR_LIST.filter(
      (e) => e.when !== undefined && (MORNING.test(e.when) || EVENING.test(e.when)),
    )
    expect(bound.map((e) => `${e.title}: ${e.when}`)).toEqual([])
  })

  it('shows no formula in the Dhikr list that the Azkar lists already carry', () => {
    const azkar = new Set([...AZKAR_SABAH, ...AZKAR_MASA].map((e) => e.ar))
    expect(DHIKR_LIST.filter((e) => azkar.has(e.ar)).map((e) => e.title)).toEqual([])
  })
})
