import { useRef, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Camera, CheckCircle } from '@phosphor-icons/react'
import { Spinner } from '@components'
import { useSubmitFlyer, MAX_CAPTION_LENGTH } from './useSubmitFlyer'

const INPUT_CLASS =
  'w-full bg-cream-card border border-divider rounded-card px-3 py-2 text-sm text-text-dark placeholder:text-text-muted outline-none focus:border-sage-light'

/**
 * The short way to announce an event: photograph the poster instead of filling in the
 * form below it. The picture is parked for review and read by a human, so nothing here
 * reaches the app unseen.
 */
export function FlyerUpload(): JSX.Element {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const { previewUrl, caption, status, errorKey, selectFile, setCaption, submit, reset } =
    useSubmitFlyer()

  const pick = (event: ChangeEvent<HTMLInputElement>): void => {
    selectFile(event.target.files?.[0] ?? null)
    // Clear the input so picking the very same file again still fires a change event.
    event.target.value = ''
  }

  if (status === 'success') {
    return (
      <section className="flex items-start gap-3 bg-cream-card border border-divider rounded-card p-3">
        <CheckCircle size={22} weight="fill" aria-hidden="true" className="text-primary shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="m-0 text-sm font-medium text-text-dark">{t('submit.flyer.successTitle')}</p>
          <p className="m-0 mt-1 text-xs text-text-muted">{t('submit.flyer.successText')}</p>
          <button type="button" onClick={reset} className="mt-2 text-xs font-medium text-moss underline">
            {t('submit.flyer.another')}
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="bg-cream-card border border-divider rounded-card p-3 space-y-3">
      <div>
        <p className="m-0 text-sm font-medium text-text-dark">{t('submit.flyer.title')}</p>
        <p className="m-0 mt-1 text-xs text-text-muted leading-relaxed">{t('submit.flyer.text')}</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={t('submit.flyer.choose')}
        onChange={pick}
      />

      {previewUrl && (
        <div className="flex items-center gap-3">
          <img
            src={previewUrl}
            alt={t('submit.flyer.previewAlt')}
            width={56}
            height={56}
            className="w-14 h-14 object-cover rounded-card border border-divider"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-xs font-medium text-moss underline"
          >
            {t('submit.flyer.another')}
          </button>
        </div>
      )}

      {previewUrl && (
        <input
          type="text"
          value={caption}
          maxLength={MAX_CAPTION_LENGTH}
          onChange={(e) => setCaption(e.target.value)}
          placeholder={t('submit.flyer.captionPlaceholder')}
          aria-label={t('submit.flyer.captionLabel')}
          className={INPUT_CLASS}
        />
      )}

      {errorKey && <p className="m-0 text-xs text-red-600" role="alert">{t(errorKey)}</p>}

      <button
        type="button"
        disabled={status === 'loading'}
        onClick={() => (previewUrl ? void submit() : inputRef.current?.click())}
        className="inline-flex items-center gap-2 bg-primary text-cream-card rounded-pill px-4 py-2 text-sm font-medium disabled:opacity-60"
      >
        {status === 'loading'
          ? <Spinner size={16} />
          : <Camera size={16} weight="fill" aria-hidden="true" />}
        {previewUrl
          ? t(status === 'loading' ? 'submit.flyer.sending' : 'submit.flyer.send')
          : t('submit.flyer.choose')}
      </button>
    </section>
  )
}
