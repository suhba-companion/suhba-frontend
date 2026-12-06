import { renderHook, act } from '@testing-library/react'
import { useAzkar } from './useAzkar'
import type { AzkarTab } from './useAzkar'

const TABS: AzkarTab[] = ['sabah', 'masa', 'dhikr']

describe('useAzkar', () => {
  it('starts on sabah', () => {
    const { result } = renderHook(() => useAzkar())
    expect(result.current.activeTab).toBe('sabah')
  })

  it.each(TABS)('switches to %s and exposes its list', (tab) => {
    const { result } = renderHook(() => useAzkar())
    act(() => { result.current.setTab(tab) })
    expect(result.current.activeTab).toBe(tab)
    expect(result.current.activeList).toEqual(result.current.listFor(tab))
  })

  it.each(TABS)('returns a non-empty %s list', (tab) => {
    const { result } = renderHook(() => useAzkar())
    expect(result.current.listFor(tab).length).toBeGreaterThan(0)
  })

  it.each(TABS)('every %s entry has the fields a card renders', (tab) => {
    const { result } = renderHook(() => useAzkar())
    for (const d of result.current.listFor(tab)) {
      expect(d.id).toBeTruthy()
      expect(d.title).toBeTruthy()
      expect(d.ar).toBeTruthy()
      expect(d.latin).toBeTruthy()
      expect(d.de).toBeTruthy()
      expect(d.count).toBeTruthy()
      expect(d.source).toBeTruthy()
      // grading nur bei Hadithen; Qur'an-Karten tragen keines.
      if (d.grading !== undefined) expect(d.grading).toBeTruthy()
    }
  })

  it('gives the evening list its own wording, not the morning one', () => {
    const { result } = renderHook(() => useAzkar())
    const masa = result.current.listFor('masa')
    // أَصْبَحْنَا heißt "wir sind in den Morgen eingetreten" und darf abends nur dort
    // stehen, wo der Wortlaut beide Tageszeiten nennt (Bika amsaynā).
    const morningOpeners = masa.filter((d) => d.ar.startsWith('أَصْبَحْنَا'))
    expect(morningOpeners).toEqual([])
    expect(masa.some((d) => d.ar.includes('أَمْسَيْنَا'))).toBe(true)
  })
})
