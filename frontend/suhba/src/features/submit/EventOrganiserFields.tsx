import { useTranslation } from 'react-i18next'
import { FormField } from './FormField'
import type { EventFieldsForm } from './useSubmitEvent'

const INPUT_CLASS =
  'w-full bg-cream-card border border-divider rounded-card px-3 py-2.5 text-sm text-text-dark placeholder:text-text-muted outline-none focus:border-sage-light'
const CHECKBOX_ROW = 'flex items-center gap-3 cursor-pointer'

interface EventOrganiserFieldsProps {
  form: EventFieldsForm
}

export function EventOrganiserFields({ form }: EventOrganiserFieldsProps): JSX.Element {
  const { t } = useTranslation()
  const { data, errors, update } = form

  return (
    <>
      <FormField label={t('submit.event.organizerLabel')}>
        <input
          type="text"
          value={data.organizer}
          onChange={(e) => update('organizer', e.target.value)}
          placeholder={t('submit.event.organizerPlaceholder')}
          className={INPUT_CLASS}
        />
      </FormField>
      <label className={CHECKBOX_ROW}>
        <input
          type="checkbox"
          checked={data.requiresRegistration}
          onChange={(e) => update('requiresRegistration', e.target.checked)}
          className="w-4 h-4 accent-primary"
        />
        <span className="text-sm text-text-dark">{t('submit.event.requiresRegistrationLabel')}</span>
      </label>
      <FormField label={t('submit.event.registrationUrlLabel')} error={errors.registrationUrl}>
        <input
          type="url"
          inputMode="url"
          value={data.registrationUrl}
          onChange={(e) => update('registrationUrl', e.target.value)}
          placeholder={t('submit.event.registrationUrlPlaceholder')}
          className={INPUT_CLASS}
        />
      </FormField>
      <label className={CHECKBOX_ROW}>
        <input
          type="checkbox"
          checked={data.isFree}
          onChange={(e) => update('isFree', e.target.checked)}
          className="w-4 h-4 accent-primary"
        />
        <span className="text-sm text-text-dark">{t('submit.event.isFreeLabel')}</span>
      </label>
      {/* Hidden for a free event: a price next to a ticked "free" is a contradiction the
          backend rejects, so the field is not offered rather than explained away. */}
      {!data.isFree && (
        <>
          <FormField label={t('submit.event.priceLabel')} error={errors.price}>
            <input
              type="text"
              inputMode="decimal"
              value={data.price}
              onChange={(e) => update('price', e.target.value)}
              placeholder={t('submit.event.pricePlaceholder')}
              className={INPUT_CLASS}
            />
          </FormField>
          {data.price.trim() !== '' && (
            <label className={CHECKBOX_ROW}>
              <input
                type="checkbox"
                checked={data.priceFrom}
                onChange={(e) => update('priceFrom', e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <span className="text-sm text-text-dark">{t('submit.event.priceFromLabel')}</span>
            </label>
          )}
        </>
      )}
    </>
  )
}
