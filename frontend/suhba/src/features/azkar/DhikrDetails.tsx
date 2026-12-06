import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Dhikr } from '../../types'
import { localizeDhikr } from './localizeDhikr'

// Auf der Karte steht nur, was rezitiert wird; woher es stammt und wie es eingestuft
// ist, klappt der Info-Knopf hier auf. Der Zeitpunkt steht hier bewusst nicht: wie oft
// sagt das Zähl-Badge, und ob morgens oder abends sagt die Sammlung.
const FIELDS = ['source', 'grading', 'note'] as const

type DhikrField = (typeof FIELDS)[number]

export type DhikrDetailsTone = 'card' | 'hero'

const TONE: Record<DhikrDetailsTone, { root: string; label: string; value: string }> = {
  card: { root: 'border-t border-divider px-4 py-3', label: 'text-text-muted/70', value: 'text-text-muted' },
  hero: { root: 'rounded-card bg-white/10 px-3 py-2.5 mb-4', label: 'text-cream-card/60', value: 'text-cream-card/85' },
}

interface DhikrDetailsProps {
  id: string
  dhikr: Dhikr
  tone?: DhikrDetailsTone
}

export function DhikrDetails({ id, dhikr, tone = 'card' }: DhikrDetailsProps): JSX.Element {
  const { t, i18n } = useTranslation()
  const text = localizeDhikr(dhikr, i18n.language)
  const style = TONE[tone]
  // Ist der Beleg ein Hadith, steht er ausformuliert da und die Fundstelle darunter.
  // Ohne ihn trägt die Zeile nur die Fundstelle.
  const values: Record<DhikrField, ReactNode> = {
    source:
      text.hadith === undefined ? (
        dhikr.source
      ) : (
        <>
          <span className="block">{text.hadith}</span>
          <span className={`block mt-1 ${style.label}`}>{dhikr.source}</span>
        </>
      ),
    // Neben "Qur'an 2:255" noch einmal "Qur'an" zu schreiben, sagt nichts. Steht die
    // Einstufung schon am Anfang der Quelle, fällt die Zeile weg; "Qur'an / Tugend
    // hasan" neben "Qur'an 112" bleibt, die trägt mehr als die Fundstelle.
    grading:
      text.grading !== undefined && dhikr.source.startsWith(text.grading)
        ? undefined
        : text.grading,
    note: text.note,
  }

  return (
    <dl id={id} className={`m-0 space-y-2.5 ${style.root}`}>
      {FIELDS.filter((field) => values[field] !== undefined).map((field) => (
        <div key={field}>
          <dt className={`text-[10px] uppercase tracking-wider ${style.label}`}>
            {t(`azkar.details.${field}`)}
          </dt>
          <dd className={`m-0 mt-0.5 text-[12px] leading-relaxed ${style.value}`}>{values[field]}</dd>
        </div>
      ))}
    </dl>
  )
}
