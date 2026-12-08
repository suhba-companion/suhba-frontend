import { useTranslation } from 'react-i18next'
import { Info, Storefront, Certificate, MagnifyingGlass } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { Button, Modal } from '@components'
import { useHalalNotice } from './useHalalNotice'

/**
 * One icon per paragraph, in the order the notice reads: whose claim it is, who
 * does check it, and that the reader has to check for themselves. Falls back to
 * Info if the translation ever grows a fourth paragraph.
 */
const POINT_ICONS: readonly Icon[] = [Storefront, Certificate, MagnifyingGlass]

/**
 * The halal disclaimer: shown once when the Halal tab is first opened, and
 * reachable afterwards through the (i) button this component also renders.
 * Mount it exactly once per Halal screen — it owns both the button and the sheet.
 */
export function HalalNotice(): JSX.Element {
  const { t } = useTranslation()
  const { isOpen, dontShowAgain, setDontShowAgain, open, close } = useHalalNotice()
  const paragraphs = t('halal.notice.paragraphs', { returnObjects: true }) as unknown as string[]

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={t('halal.notice.openLabel')}
        className="shrink-0 p-1.5 -m-1.5 rounded-full text-text-muted hover:text-moss transition-colors"
      >
        <Info size={16} weight="regular" aria-hidden="true" />
      </button>

      {isOpen && (
        <Modal onClose={close} title={t('halal.notice.title')}>
          {/* text-start: the placeholder screen centres its card, and the sheet
              is a child of it — without this the notice inherits that centring. */}
          <div className="text-start">
            <ul className="list-none m-0 px-4 pt-4 pb-2 divide-y divide-divider">
              {paragraphs.map((paragraph, index) => {
                const PointIcon = POINT_ICONS[index] ?? Info
                return (
                  <li key={paragraph} className="flex items-start gap-3 py-4 first:pt-0">
                    <PointIcon size={20} weight="regular" aria-hidden="true" className="text-moss shrink-0 mt-0.5" />
                    <p className="flex-1 min-w-0 m-0 text-sm text-text-muted leading-relaxed">
                      {paragraph}
                    </p>
                  </li>
                )
              })}
            </ul>

            {/* Sticky: on a small phone the three points scroll, and "Verstanden"
                has to stay reachable without hunting for it. */}
            <div className="sticky bottom-0 bg-cream-card border-t border-divider px-4 pt-3 pb-4 space-y-3">
              <label className="flex items-center gap-3 cursor-pointer w-fit">
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => setDontShowAgain(e.target.checked)}
                  className="w-4 h-4 accent-moss"
                />
                <span className="text-sm text-text-muted">{t('halal.notice.dontShowAgain')}</span>
              </label>

              <Button size="lg" onClick={close}>
                {t('halal.notice.confirm')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
