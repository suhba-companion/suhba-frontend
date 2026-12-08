import { useTranslation } from 'react-i18next'
import { ArrowLeft } from '@phosphor-icons/react'

interface BackLinkProps {
  onClick: () => void
}

/** Zurück zur Auswahl, ohne das Sheet zu schließen. */
export function BackLink({ onClick }: BackLinkProps): JSX.Element {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-dark transition-colors"
    >
      <ArrowLeft size={14} weight="bold" aria-hidden="true" />
      {t('submit.choice.back')}
    </button>
  )
}
