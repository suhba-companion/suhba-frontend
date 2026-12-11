import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from '@components'
import { AddEventChoice, type AddEventPath } from './AddEventChoice'
import { BackLink } from './BackLink'
import { FlyerUpload } from './FlyerUpload'
import { SubmitEventForm } from './SubmitEventForm'

type AddEventMode = 'choice' | AddEventPath

interface AddEventModalProps {
  onClose: () => void
}

const TITLE_KEY: Record<AddEventMode, string> = {
  choice: 'submit.choice.title',
  flyer: 'submit.choice.flyerTitle',
  form: 'submit.event.formLabel',
}

/**
 * Eine Veranstaltung kommt auf zwei Wegen herein, und der Weg wird gewählt, bevor
 * das Formular aufgeht: sonst scrollt man am kurzen Weg vorbei, um ihn zu finden.
 */
export function AddEventModal({ onClose }: AddEventModalProps): JSX.Element {
  const { t } = useTranslation()
  const [mode, setMode] = useState<AddEventMode>('choice')

  return (
    // Mittig statt als Sheet an der Unterkante: hier wird etwas ausgefüllt oder ein
    // Plakat ausgewählt, und beides ist ein eigener Vorgang, kein Zettel am Fuß der Liste.
    <Modal title={t(TITLE_KEY[mode])} onClose={onClose} placement="center">
      {mode === 'choice' && <AddEventChoice onPick={setMode} />}

      {mode === 'flyer' && (
        <div className="p-4 space-y-3">
          <BackLink onClick={() => setMode('choice')} />
          <FlyerUpload />
        </div>
      )}

      {mode === 'form' && (
        <>
          <div className="px-4 pt-3">
            <BackLink onClick={() => setMode('choice')} />
          </div>
          <SubmitEventForm onDone={onClose} />
          <div className="px-4 pb-5 -mt-1">
            <button
              type="button"
              onClick={() => setMode('flyer')}
              className="text-xs font-medium text-moss underline"
            >
              {t('submit.choice.toFlyer')}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}

