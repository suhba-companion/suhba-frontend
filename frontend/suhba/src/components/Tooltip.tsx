import { type ReactNode } from 'react'

// Zentriert über dem Element; sitzt das nah am rechten Rand, läuft der Tooltip aus
// dem Bild — dann bündig mit seiner rechten Kante ausrichten.
type TooltipAlign = 'center' | 'end'

const POSITION: Record<TooltipAlign, string> = {
  center: 'left-1/2 -translate-x-1/2',
  end: 'end-0',
}

interface TooltipProps {
  label: string
  align?: TooltipAlign
  children: ReactNode
}

export function Tooltip({ label, align = 'center', children }: TooltipProps): JSX.Element {
  return (
    // Kein title-Attribut: der Browser zeigt sonst seinen eigenen Tooltip zusätzlich
    // zu diesem. Den Namen trägt das Element darin über aria-label.
    <span className="relative group inline-flex">
      {children}
      <span
        role="tooltip"
        className={[
          'pointer-events-none absolute bottom-full z-20 mb-1.5 px-2 py-0.5 rounded',
          'text-[11px] font-medium bg-text-dark text-cream-card whitespace-nowrap',
          'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100',
          'transition-opacity duration-150',
          POSITION[align],
        ].join(' ')}
      >
        {label}
      </span>
    </span>
  )
}
