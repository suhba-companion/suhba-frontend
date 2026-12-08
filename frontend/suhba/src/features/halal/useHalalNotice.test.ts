import { act, renderHook } from '@testing-library/react'
import { useHalalNotice } from './useHalalNotice'

const STORAGE_KEY = 'suhba.halal.noticeDismissed'

describe('useHalalNotice', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('opens on the first visit', () => {
    const { result } = renderHook(() => useHalalNotice())
    expect(result.current.isOpen).toBe(true)
    expect(result.current.dontShowAgain).toBe(false)
  })

  it('stays closed once the user ticked "Nicht mehr anzeigen"', () => {
    localStorage.setItem(STORAGE_KEY, 'true')
    const { result } = renderHook(() => useHalalNotice())
    expect(result.current.isOpen).toBe(false)
  })

  it('remembers the tick across visits', () => {
    const first = renderHook(() => useHalalNotice())
    act(() => { first.result.current.setDontShowAgain(true) })
    act(() => { first.result.current.close() })

    expect(localStorage.getItem(STORAGE_KEY)).toBe('true')
    expect(renderHook(() => useHalalNotice()).result.current.isOpen).toBe(false)
  })

  it('closing without the tick shows the notice again next time', () => {
    const { result } = renderHook(() => useHalalNotice())
    act(() => { result.current.close() })

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(renderHook(() => useHalalNotice()).result.current.isOpen).toBe(true)
  })

  it('unticking in a reopened notice brings it back', () => {
    localStorage.setItem(STORAGE_KEY, 'true')
    const { result } = renderHook(() => useHalalNotice())

    act(() => { result.current.open() })
    expect(result.current.dontShowAgain).toBe(true)

    act(() => { result.current.setDontShowAgain(false) })
    act(() => { result.current.close() })

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('survives storage being blocked', () => {
    // Safari private mode throws on both reads and writes.
    const store = window.localStorage
    const getItem = vi.spyOn(store, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const setItem = vi.spyOn(store, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    try {
      const { result } = renderHook(() => useHalalNotice())
      expect(result.current.isOpen).toBe(true)
      act(() => { result.current.setDontShowAgain(true) })
      expect(() => act(() => { result.current.close() })).not.toThrow()
    } finally {
      getItem.mockRestore()
      setItem.mockRestore()
    }
  })
})
