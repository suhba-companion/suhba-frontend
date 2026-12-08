import { type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface TopBarProps {
  title?: string;
  rightAction?: ReactNode;
  backAction?: () => void;
}

export function TopBar({ title = 'Suhba', rightAction, backAction }: TopBarProps): JSX.Element {
  const { t } = useTranslation()

  return (
    <header className="bg-cream-card border-b border-divider flex items-center px-4 h-[calc(3.5rem_+_env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] shrink-0 gap-3">
      {backAction !== undefined && (
        <button
          type="button"
          onClick={backAction}
          aria-label={t('topBar.back')}
          className="text-text-muted hover:text-text-dark transition-colors -ml-1 p-1 rounded-md text-xl leading-none shrink-0"
        >
          ←
        </button>
      )}
      {backAction !== undefined && (
        <span className="text-text-dark font-semibold text-lg tracking-wide flex-1 truncate">
          {title}
        </span>
      )}
      <div className="flex-1" />
      {rightAction !== undefined && (
        <div className="ml-auto shrink-0">{rightAction}</div>
      )}
    </header>
  )
}
