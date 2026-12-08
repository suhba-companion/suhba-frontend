import { useState } from 'react'

/**
 * Remembers that the user ticked "Nicht mehr anzeigen" on the halal disclaimer.
 * Per device, like every other Suhba preference — the app has no accounts.
 */
const STORAGE_KEY = 'suhba.halal.noticeDismissed'

function readDismissed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    // Private mode or blocked storage. Showing the notice again is the safe side.
    return false
  }
}

function writeDismissed(dismissed: boolean): void {
  try {
    if (dismissed) localStorage.setItem(STORAGE_KEY, 'true')
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Not being able to remember the choice is no reason to refuse it.
  }
}

export interface HalalNoticeState {
  isOpen: boolean
  dontShowAgain: boolean
  setDontShowAgain: (value: boolean) => void
  open: () => void
  close: () => void
}

export function useHalalNotice(): HalalNoticeState {
  // Lazy initialisers: the very first render already knows whether the notice is
  // due, so it never flashes up for someone who dismissed it long ago.
  const [isOpen, setIsOpen] = useState<boolean>(() => !readDismissed())
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(readDismissed)

  const open = (): void => {
    // Reopening via the (i) shows the stored choice, so it can be undone here too.
    setDontShowAgain(readDismissed())
    setIsOpen(true)
  }

  // Every way out of the sheet — button, X, Escape, backdrop — saves the tick.
  const close = (): void => {
    writeDismissed(dontShowAgain)
    setIsOpen(false)
  }

  return { isOpen, dontShowAgain, setDontShowAgain, open, close }
}
