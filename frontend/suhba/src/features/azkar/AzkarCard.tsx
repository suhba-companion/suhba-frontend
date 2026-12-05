import { useTranslation } from 'react-i18next'
import { TasbihCounterIcon, Tooltip } from '@components'
import type { Dhikr } from '../../types'

interface AzkarCardProps {
  dhikr: Dhikr
  onSelect?: (dhikr: Dhikr) => void
}

export function AzkarCard({ dhikr, onSelect }: AzkarCardProps): JSX.Element {
  const { t } = useTranslation()

  return (
    <li className="bg-cream-card border border-divider rounded-card shadow-sm">
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-dark m-0 leading-snug">{dhikr.title}</p>
          {dhikr.when !== undefined && (
            <p className="text-[11px] text-text-muted m-0 mt-0.5">{dhikr.when}</p>
          )}
        </div>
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
                aria-label={t('azkar.openCounter', { title: dhikr.title })}
                className="p-1.5 -m-1 rounded-full text-moss hover:bg-sage-tint active:scale-95 transition"
              >
                <TasbihCounterIcon size={20} />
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
        <p className="text-[13px] text-text-muted m-0 leading-relaxed whitespace-pre-line">{dhikr.de}</p>
        {dhikr.note !== undefined && (
          <p className="text-[12px] text-text-muted/90 m-0 leading-relaxed italic">{dhikr.note}</p>
        )}
        <p className="text-[11px] text-text-muted m-0 pt-1">
          {`${dhikr.source} · ${dhikr.grading}`}
        </p>
      </div>
    </li>
  )
}
