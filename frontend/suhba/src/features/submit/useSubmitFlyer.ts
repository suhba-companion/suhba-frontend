import { useEffect, useState } from 'react'
import { submitFlyer } from '../../services/flyerService'
import { downscaleImage } from '../../utils/image'

export type FlyerStatus = 'idle' | 'loading' | 'success' | 'error'

// The camera roll on a phone holds photos far bigger than any poster needs to be, and a
// 20 MB panorama should fail here rather than after a long upload on mobile data.
const MAX_SOURCE_BYTES = 12 * 1024 * 1024
export const MAX_CAPTION_LENGTH = 500

interface UseSubmitFlyer {
  file: File | null
  previewUrl: string | null
  caption: string
  status: FlyerStatus
  errorKey: string | null
  selectFile: (file: File | null) => void
  setCaption: (caption: string) => void
  submit: () => Promise<void>
  reset: () => void
}

export function useSubmitFlyer(): UseSubmitFlyer {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [status, setStatus] = useState<FlyerStatus>('idle')
  const [errorKey, setErrorKey] = useState<string | null>(null)

  // The object URL is a handle the browser keeps alive until it is revoked, so every
  // replaced preview has to be released, including the last one on unmount.
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const selectFile = (next: File | null): void => {
    setStatus('idle')
    if (!next) {
      setFile(null)
      setPreviewUrl(null)
      setErrorKey(null)
      return
    }
    if (!next.type.startsWith('image/')) {
      setErrorKey('submit.flyer.errorType')
      return
    }
    if (next.size > MAX_SOURCE_BYTES) {
      setErrorKey('submit.flyer.errorSize')
      return
    }
    setErrorKey(null)
    setFile(next)
    setPreviewUrl(URL.createObjectURL(next))
  }

  const submit = async (): Promise<void> => {
    if (!file) return
    setStatus('loading')
    setErrorKey(null)
    try {
      await submitFlyer(await downscaleImage(file), caption)
      setStatus('success')
    } catch {
      setStatus('error')
      setErrorKey('submit.flyer.errorFailed')
    }
  }

  const reset = (): void => {
    setFile(null)
    setPreviewUrl(null)
    setCaption('')
    setStatus('idle')
    setErrorKey(null)
  }

  return { file, previewUrl, caption, status, errorKey, selectFile, setCaption, submit, reset }
}
