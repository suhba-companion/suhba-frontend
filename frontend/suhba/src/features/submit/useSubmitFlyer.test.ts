import { renderHook, act, waitFor } from '@testing-library/react'
import { useSubmitFlyer } from './useSubmitFlyer'

const image = (bytes: number, type = 'image/jpeg'): File =>
  new File([new Uint8Array(bytes)], 'poster.jpg', { type })

describe('useSubmitFlyer', () => {
  beforeEach(() => {
    // The file picker filters by accept="image/*", but a drag-and-drop or an odd browser
    // can still hand the hook anything, so the guards are tested here.
    vi.stubGlobal('createImageBitmap', undefined)
    // Distinct handles, like a real browser: the hook only releases a preview it replaced.
    let handle = 0
    URL.createObjectURL = vi.fn(() => `blob:preview-${++handle}`)
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('starts empty and idle', () => {
    const { result } = renderHook(() => useSubmitFlyer())

    expect(result.current.status).toBe('idle')
    expect(result.current.file).toBeNull()
    expect(result.current.previewUrl).toBeNull()
  })

  it('rejects a file that is not an image', () => {
    const { result } = renderHook(() => useSubmitFlyer())

    act(() => { result.current.selectFile(new File(['x'], 'notes.txt', { type: 'text/plain' })) })

    expect(result.current.errorKey).toBe('submit.flyer.errorType')
    expect(result.current.file).toBeNull()
  })

  it('rejects an image far bigger than any poster needs to be', () => {
    const { result } = renderHook(() => useSubmitFlyer())

    act(() => { result.current.selectFile(image(13 * 1024 * 1024)) })

    expect(result.current.errorKey).toBe('submit.flyer.errorSize')
    expect(result.current.file).toBeNull()
  })

  it('releases the previous preview when another photo is picked', () => {
    const { result } = renderHook(() => useSubmitFlyer())

    act(() => { result.current.selectFile(image(32)) })
    act(() => { result.current.selectFile(image(64)) })

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith('blob:preview-2')
  })

  it('does nothing on submit without a photo', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useSubmitFlyer())

    await act(async () => { await result.current.submit() })

    expect(fetchMock).not.toHaveBeenCalled()
    expect(result.current.status).toBe('idle')
  })

  it('reset clears the photo, caption and status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true } as Response))
    const { result } = renderHook(() => useSubmitFlyer())

    act(() => { result.current.selectFile(image(32)) })
    act(() => { result.current.setCaption('Samstag 18 Uhr') })
    await act(async () => { await result.current.submit() })
    await waitFor(() => expect(result.current.status).toBe('success'))

    act(() => { result.current.reset() })

    expect(result.current.file).toBeNull()
    expect(result.current.caption).toBe('')
    expect(result.current.status).toBe('idle')
  })
})
