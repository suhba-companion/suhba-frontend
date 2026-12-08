import { useTranslation } from 'react-i18next'

/** Lives apart from ErrorBoundary: a class component cannot use the translation hook. */
export function ErrorFallback(): JSX.Element {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col items-center justify-center p-8 text-center text-text-muted">
      <p className="text-base font-medium text-text-dark">{t('common.errorTitle')}</p>
      <p className="text-sm mt-1">{t('common.errorBody')}</p>
    </div>
  )
}
