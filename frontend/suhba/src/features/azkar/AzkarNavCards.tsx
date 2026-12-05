import { useTranslation } from 'react-i18next'
import type { AzkarTab } from './useAzkar'
import { AZKAR_COLLECTIONS } from './useAzkar'
import type { Dhikr } from '../../types'

// Sabah und Masa' bilden das Paar des Tages und stehen nebeneinander; Dhikr ist an
// keine Tageszeit gebunden und bekommt deshalb die volle Breite darunter.
const CARDS: Record<AzkarTab, { arabic: string; gradient: string; wide: boolean }> = {
  sabah: {
    arabic: 'أذكار الصباح',
    gradient: 'linear-gradient(140deg, var(--color-primary), var(--color-moss))',
    wide: false,
  },
  masa: {
    arabic: 'أذكار المساء',
    gradient: 'linear-gradient(140deg, var(--color-moss), var(--color-primary))',
    wide: false,
  },
  dhikr: {
    arabic: 'الذِّكْر',
    gradient: 'linear-gradient(110deg, var(--color-badge), var(--color-selected))',
    wide: true,
  },
}

interface AzkarNavCardsProps {
  activeTab: AzkarTab
  setTab: (tab: AzkarTab) => void
  listFor: (tab: AzkarTab) => Dhikr[]
}

export function AzkarNavCards({ activeTab, setTab, listFor }: AzkarNavCardsProps): JSX.Element {
  const { t } = useTranslation()

  return (
    <div
      className="grid grid-cols-2 gap-3"
      role="tablist"
      aria-label={t('azkar.navCardsLabel')}
    >
      {AZKAR_COLLECTIONS.map((tab) => {
        const card = CARDS[tab]
        const isActive = tab === activeTab

        return (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => setTab(tab)}
            className={[
              'rounded-card p-4 text-cream-card text-start transition-all',
              card.wide ? 'col-span-2 flex items-center justify-between' : '',
              isActive ? 'opacity-100 shadow-md' : 'opacity-60 hover:opacity-75',
            ].join(' ')}
            style={{ background: card.gradient }}
          >
            <span className="block">
              <span className="block text-[10px] uppercase tracking-[0.12em] text-cream-card/70 font-semibold mb-2">
                {t(`azkar.collection.${tab}`)}
              </span>
              <span
                className={card.wide ? 'block text-xl font-semibold leading-snug' : 'block text-xl font-semibold leading-snug mb-3'}
                style={{ fontFamily: "'Amiri', serif" }}
                dir="rtl"
                lang="ar"
              >
                {card.arabic}
              </span>
            </span>
            <span className="block text-[11px] text-cream-card/60">
              {t('azkar.entryCount', { value: listFor(tab).length })}
            </span>
          </button>
        )
      })}
    </div>
  )
}
