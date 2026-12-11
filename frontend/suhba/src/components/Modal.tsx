import { type ReactNode, type PointerEvent as ReactPointerEvent, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from '@phosphor-icons/react'

/**
 * Wo das Fenster sitzt. `sheet` fährt es auf dem Telefon von unten herein und klebt
 * an der Unterkante - richtig für etwas, das man liest und wieder wegwischt. `center`
 * stellt es mittig in den Schirm, mit Luft an allen vier Seiten: richtig für etwas,
 * das man ausfüllt, weil ein Formular sonst aussieht, als hinge es am Fuß der Seite.
 */
export type ModalPlacement = 'sheet' | 'center'

interface ModalProps {
  onClose: () => void
  title: string
  placement?: ModalPlacement
  children: ReactNode
}

const OUTER_CLASS: Record<ModalPlacement, string> = {
  sheet:  'items-end sm:items-center p-0 sm:p-4',
  center: 'items-center p-4',
}

const PANEL_CLASS: Record<ModalPlacement, string> = {
  // Unten angedockt: oben abgerundet, unten bündig, und die Safe-Area als Polster,
  // damit der Senden-Knopf nicht unter der iOS-Leiste verschwindet.
  sheet:  'rounded-t-2xl sm:rounded-2xl max-h-[90%] pb-[max(env(safe-area-inset-bottom),0.5rem)]',
  // Mittig: rundum abgerundet, und die Höhe lässt den Rand des Bildschirms frei,
  // sonst stößt das Fenster oben und unten an und sieht wieder wie ein Sheet aus.
  center: 'rounded-2xl max-h-[calc(100%-2rem)] pb-2',
}

/** Wie weit ein Finger wandern darf, damit es noch als Tipp auf den Hintergrund zählt. */
const TAP_SLOP_PX = 10

/**
 * Sperrt alles, was hinter dem Sheet scrollen könnte, und gibt die alten Werte zurück.
 * `document.body` allein genügt nicht: die App scrollt in `<main>`, der Body steht still.
 */
function lockScroll(): () => void {
  const targets = [document.body, document.querySelector('main')]
    .filter((el): el is HTMLElement => el !== null)
    .map((el) => ({ el, overflow: el.style.overflow }))
  targets.forEach(({ el }) => { el.style.overflow = 'hidden' })
  return () => { targets.forEach(({ el, overflow }) => { el.style.overflow = overflow }) }
}

export function Modal({ onClose, title, placement = 'sheet', children }: ModalProps): JSX.Element {
  const { t } = useTranslation()
  const pressStart = useRef<{ x: number; y: number } | null>(null)
  const wasDrag = useRef(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  // Eigener Effekt ohne Abhängigkeiten: `onClose` ist bei jedem Render eine neue
  // Funktion, die Sperre würde sonst bei jedem Render auf- und zugehen.
  useEffect(lockScroll, [])

  /**
   * Ein Wisch auf der abgedunkelten Fläche ist ein Scrollversuch, kein Schließen.
   * Der Browser feuert nach einem Wisch trotzdem ein `click`, deshalb merkt sich
   * der Zeiger, ob er gewandert ist, und `handleBackdropClick` verwirft es dann.
   * Ein Klick ohne vorherige Zeigerbewegung — Tastatur, Hilfsmittel — schließt wie bisher.
   */
  const handlePointerDown = (e: ReactPointerEvent): void => {
    pressStart.current = { x: e.clientX, y: e.clientY }
    wasDrag.current = false
  }

  const handlePointerUp = (e: ReactPointerEvent): void => {
    const start = pressStart.current
    pressStart.current = null
    wasDrag.current =
      start !== null && Math.hypot(e.clientX - start.x, e.clientY - start.y) > TAP_SLOP_PX
  }

  const handleBackdropClick = (): void => {
    const dragged = wasDrag.current
    wasDrag.current = false
    if (!dragged) onClose()
  }

  return (
    // `inset-0` statt `top-0 h-dvh`: ein fixiertes Element mit dvh-Höhe reicht auf iOS
    // unter die eingeblendete Safari-Leiste, und genau dort sitzt der Senden-Knopf.
    <div className={`fixed inset-0 z-50 flex justify-center ${OUTER_CLASS[placement]}`}>
      <div
        className="absolute inset-0 bg-black/50"
        aria-hidden="true"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={handleBackdropClick}
      />
      <div
        data-placement={placement}
        className={`relative bg-cream-card w-full sm:max-w-lg flex flex-col overflow-hidden shadow-xl ${PANEL_CLASS[placement]}`}
      >
        <div className="bg-cream-card border-b border-divider px-4 py-3 flex items-center justify-between rounded-t-2xl shrink-0">
          <h2 className="text-base font-semibold text-text-dark truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1.5 rounded-full transition-colors text-text-muted hover:text-text-dark shrink-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {children}
        </div>
      </div>
    </div>
  )
}
