import { useTranslation } from 'react-i18next'
import { FormField } from './FormField'
import { EventCategoryPicker } from './EventCategoryPicker'
import type { EventFieldsForm } from './useSubmitEvent'

const INPUT_CLASS =
  'w-full bg-cream-card border border-divider rounded-card px-3 py-2.5 text-sm text-text-dark placeholder:text-text-muted outline-none focus:border-sage-light'

interface EventWhatFieldsProps {
  form: EventFieldsForm
}

export function EventWhatFields({ form }: EventWhatFieldsProps): JSX.Element {
  const { t } = useTranslation()
  const { data, errors, update } = form

  return (
    <>
      <FormField label={t('submit.event.titleLabel')} error={errors.title}>
        <input
          type="text"
          value={data.title}
          onChange={(e) => update('title', e.target.value)}
          placeholder={t('submit.event.titlePlaceholder')}
          className={INPUT_CLASS}
        />
      </FormField>
      <EventCategoryPicker
        value={data.categories}
        error={errors.categories}
        onChange={(next) => update('categories', next)}
      />
      <FormField label={t('submit.event.descriptionLabel')}>
        <textarea
          value={data.description}
          onChange={(e) => update('description', e.target.value)}
          placeholder={t('submit.event.descriptionPlaceholder')}
          rows={3}
          className={`${INPUT_CLASS} resize-none`}
        />
      </FormField>
    </>
  )
}
