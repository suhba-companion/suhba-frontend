import { useTranslation } from 'react-i18next'
import { CheckCircle } from '@phosphor-icons/react'
import { useSubmitEvent } from './useSubmitEvent'
import { FormField } from './FormField'
import { FormSection } from './FormSection'
import { EventWhatFields } from './EventWhatFields'
import { EventTimingFields } from './EventTimingFields'
import { EventAudienceFields } from './EventAudienceFields'
import { EventOrganiserFields } from './EventOrganiserFields'

const INPUT_CLASS =
  'w-full bg-cream-card border border-divider rounded-card px-3 py-2.5 text-sm text-text-dark placeholder:text-text-muted outline-none focus:border-sage-light'

interface SubmitEventFormProps {
  /** Schließt das Modal, aus der Danke-Ansicht heraus. */
  onDone: () => void
}

/**
 * Sechzehn Felder, gegliedert in fünf Abschnitte. Die Reihenfolge folgt der Frage,
 * die man sich beim Ausfüllen stellt: was, wann, wo, für wen, von wem.
 */
export function SubmitEventForm({ onDone }: SubmitEventFormProps): JSX.Element {
  const { t } = useTranslation()
  const form = useSubmitEvent()
  const { data, errors, status, update, submit } = form

  if (status === 'success') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
        <CheckCircle size={48} weight="fill" className="text-primary" aria-hidden="true" />
        <p className="font-semibold text-text-dark m-0">{t('submit.event.successTitle')}</p>
        <p className="text-sm text-text-muted m-0">{t('submit.event.successText')}</p>
        <button
          type="button"
          onClick={onDone}
          className="bg-primary text-cream-card rounded-pill px-6 py-2.5 text-sm font-medium"
        >
          {t('submit.event.doneButton')}
        </button>
      </div>
    )
  }

  return (
    <form
      aria-label={t('submit.event.formLabel')}
      onSubmit={(e) => { e.preventDefault(); void submit() }}
      noValidate
    >
      <div className="px-4 pb-4 pt-3 space-y-5">
        <FormSection title={t('submit.event.sectionWhat')}>
          <EventWhatFields form={form} />
        </FormSection>

        <FormSection title={t('submit.event.sectionWhen')}>
          <EventTimingFields form={form} />
        </FormSection>

        <FormSection title={t('submit.event.sectionWhere')}>
          <FormField label={t('submit.event.addressLabel')} error={errors.address}>
            <input
              type="text"
              value={data.address}
              onChange={(e) => update('address', e.target.value)}
              placeholder={t('submit.event.addressPlaceholder')}
              className={INPUT_CLASS}
            />
          </FormField>
          <FormField label={t('submit.event.districtLabel')} error={errors.district}>
            <input
              type="text"
              value={data.district}
              onChange={(e) => update('district', e.target.value)}
              placeholder={t('submit.event.districtPlaceholder')}
              className={INPUT_CLASS}
            />
          </FormField>
        </FormSection>

        <FormSection title={t('submit.event.sectionWho')}>
          <EventAudienceFields form={form} />
        </FormSection>

        <FormSection title={t('submit.event.sectionOrganiser')}>
          <EventOrganiserFields form={form} />
        </FormSection>

        <div className="pt-1 space-y-3">
          {status === 'error' && (
            <p className="text-red-600 text-sm" role="alert">
              {form.errorDetail ?? t('submit.event.errorText')}
            </p>
          )}
          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full bg-primary text-cream-card rounded-card py-3 text-sm font-medium hover:bg-moss active:bg-moss transition-colors disabled:opacity-60"
          >
            {status === 'loading' ? t('submit.event.submitting') : t('submit.event.submitButton')}
          </button>
        </div>
      </div>
    </form>
  )
}
