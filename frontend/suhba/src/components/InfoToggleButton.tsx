import { Info } from '@phosphor-icons/react'

// Steht neben dem Zähl-Knopf und soll aussehen wie er: gleiche Strichstärke, gleiche
// Größe, gleicher Hover. Deshalb 'regular' und nie 'fill' — der gefüllte Kreis wäre
// der einzige massive Punkt auf der Karte.
const DEFAULT_SIZE = 20

interface InfoToggleButtonProps {
  expanded: boolean
  onToggle: () => void
  // Die ID des Panels, das der Knopf auf- und zuklappt.
  controls: string
  label: string
  size?: number
  className?: string
}

export function InfoToggleButton({
  expanded,
  onToggle,
  controls,
  label,
  size = DEFAULT_SIZE,
  className = '',
}: InfoToggleButtonProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls={controls}
      aria-label={label}
      className={`p-1.5 -m-1 rounded-full active:scale-95 transition ${className}`}
    >
      <Info size={size} weight="regular" aria-hidden="true" />
    </button>
  )
}
