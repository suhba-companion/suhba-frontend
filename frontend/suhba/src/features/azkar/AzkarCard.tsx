import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { InfoToggleButton, TasbihCounterIcon, Tooltip } from '@components'
import type { Dhikr } from '../../types'
import { DhikrDetails } from './DhikrDetails'
import { localizeDhikr } from './localizeDhikr'

// Zähl-Knopf und Info-Knopf tragen dieselbe Größe, auch wenn sie an verschiedenen
// Ecken der Karte sitzen. Ihr Hover ist die eigene Schriftfarbe, auf fünfzehn Prozent
// heruntergenommen: sage-tint brachte ein zweites Grün auf die Karte, das mit nichts
// darauf zusammenhing.
const ICON_SIZE = 20

interface AzkarCardProps {
  dhikr: Dhikr
  onSelect?: (dhikr: Dhikr) => void
}

export function AzkarCard({ dhikr, onSelect }: AzkarCardProps): JSX.Element {
  const { t, i18n } = useTranslation()
  const [showDetails, setShowDetails] = useState(false)
  const detailsId = useId()
  const text = localizeDhikr(dhikr, i18n.language)

  return (
    <li className="bg-cream-card border border-divider rounded-card shadow-sm">
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
        <p className="text-sm font-semibold text-text-dark m-0 leading-snug min-w-0">{text.title}</p>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="bg-primary text-cream-card text-xs font-bold px-3 py-1 rounded-pill"
            aria-label={t('azkar.repetitions', { count: dhikr.count })}
          >
            {dhikr.count}
          </span>
          {onSelect !== undefined && (
            <Tooltip label={t('azkar.counter.tapToCount')} align="end">
              <button
                type="button"
                onClick={() => onSelect(dhikr)}
                aria-label={t('azkar.openCounter', { title: text.title })}
                className="p-1.5 -m-1 rounded-full text-moss hover:bg-moss/15 active:scale-95 transition"
              >
                <TasbihCounterIcon size={ICON_SIZE} />
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      <p
        className="font-amiri text-[1.65rem] text-text-dark leading-loose text-right m-0 px-4 pb-5 whitespace-pre-line"
        dir="rtl"
        lang="ar"
      >
        {dhikr.ar}
      </p>

      <div className="border-t border-divider px-4 py-3 space-y-1.5">
        <p className="text-sm italic text-moss m-0 whitespace-pre-line" style={{ fontFamily: 'Georgia, serif' }}>
          {dhikr.latin}
        </p>
        <p className="text-[13px] text-text-muted m-0 leading-relaxed whitespace-pre-line">{text.text}</p>
        <div className="flex justify-end pt-1">
          <Tooltip label={t(showDetails ? 'azkar.details.tipHide' : 'azkar.details.tip')} align="end">
            <InfoToggleButton
              expanded={showDetails}
              onToggle={() => setShowDetails((open) => !open)}
              controls={detailsId}
              label={t(showDetails ? 'azkar.details.hide' : 'azkar.details.show', {
                title: text.title,
              })}
              size={ICON_SIZE}
              className={`text-moss hover:bg-moss/15 ${showDetails ? 'bg-moss/15' : ''}`}
            />
          </Tooltip>
        </div>
      </div>

      {showDetails && <DhikrDetails id={detailsId} dhikr={dhikr} />}
    </li>
  )
}
