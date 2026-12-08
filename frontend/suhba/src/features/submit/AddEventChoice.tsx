import { useTranslation } from 'react-i18next'
import { Camera, PencilSimpleLine, type Icon } from '@phosphor-icons/react'

export type AddEventPath = 'flyer' | 'form'

interface AddEventChoiceProps {
  onPick: (path: AddEventPath) => void
}

interface PathOption {
  path: AddEventPath
  icon: Icon
  labelKey: string
  hintKey: string
}

const OPTIONS: PathOption[] = [
  { path: 'flyer', icon: Camera, labelKey: 'submit.choice.flyerLabel', hintKey: 'submit.choice.flyerHint' },
  { path: 'form', icon: PencilSimpleLine, labelKey: 'submit.choice.formLabel', hintKey: 'submit.choice.formHint' },
]

/**
 * Die Gabelung vor dem Formular: das Plakat fotografieren oder selbst tippen.
 * Der kurze Weg steht oben, weil er für die meisten der richtige ist.
 */
export function AddEventChoice({ onPick }: AddEventChoiceProps): JSX.Element {
  const { t } = useTranslation()

  return (
    <div className="p-4 space-y-3">
      {OPTIONS.map(({ path, icon: OptionIcon, labelKey, hintKey }) => (
        <button
          key={path}
          type="button"
          onClick={() => onPick(path)}
          className="w-full flex items-start gap-3 text-left bg-cream-card border border-divider rounded-card p-4 hover:border-moss active:border-moss transition-colors"
        >
          <OptionIcon size={22} weight="fill" aria-hidden="true" className="shrink-0 mt-0.5 text-primary" />
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-medium text-text-dark">{t(labelKey)}</span>
            <span className="block mt-1 text-xs text-text-muted leading-relaxed">{t(hintKey)}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
