import { renderHook, act, waitFor } from '@testing-library/react'
import { useEvents } from '@features/events/useEvents'
import type { Event } from '../../../types'

vi.mock('@services/eventService', () => {
  const future   = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
  const nextWeek = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
  const today    = new Date(Date.now() + 60 * 1000).toISOString() // 1 min ahead = same day
  return {
    getUpcomingEvents: vi.fn().mockResolvedValue([
      { id: '1', title: 'Freitagsgebet', categories: ['Gebet'],              address: 'Moschee',        district: '1010 Wien', lat: 48.2,  lng: 16.37, startTime: today,    isFree: true,  languages: ['Arabisch'] },
      { id: '2', title: 'Islamvortrag',  categories: ['Vortrag', 'Spende'],   address: 'Islamzentrum',   district: '1210 Wien', lat: 48.26, lng: 16.39, startTime: future,   isFree: false, audience: 'Nur Schwestern', languages: ['Arabisch', 'Deutsch'] },
      { id: '3', title: 'Jugendtreff',   categories: ['Jugend', 'Spende'],   address: 'Gemeindezentrum', district: '1100 Wien', lat: 48.18, lng: 16.37, startTime: nextWeek, isFree: true,  languages: [] },
    ] as Event[]),
  }
})

describe('useEvents', () => {
  it('starts with loading true', () => {
    const { result } = renderHook(() => useEvents())
    expect(result.current.loading).toBe(true)
  })

  it('loads events and sets loading to false', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.events).toHaveLength(3)
  })

  it('category filter keeps every event carrying that category', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Spende'))
    expect(result.current.filteredEvents.map((e) => e.title)).toEqual(['Islamvortrag', 'Jugendtreff'])
  })

  it('language filter keeps every event held in that language', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setLanguageFilter('Arabisch'))
    expect(result.current.filteredEvents.map((e) => e.title)).toEqual(['Freitagsgebet', 'Islamvortrag'])
  })

  it('a bilingual event matches either of its languages', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setLanguageFilter('Deutsch'))
    expect(result.current.filteredEvents.map((e) => e.title)).toEqual(['Islamvortrag'])
  })

  // An event whose announcement named no language must not be smuggled into a
  // language filter: the user asked for a language, not for "anything might fit".
  it('drops events that state no language once a language is picked', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setLanguageFilter('Englisch'))
    expect(result.current.filteredEvents).toHaveLength(0)
  })

  it('language narrows the category instead of replacing it', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Spende'))
    act(() => result.current.setLanguageFilter('Arabisch'))
    expect(result.current.filteredEvents.map((e) => e.title)).toEqual(['Islamvortrag'])
  })

  it('default activeFilter is Alle', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.activeFilter).toBe('Alle')
  })

  it('Alle filter returns all events', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.filteredEvents).toHaveLength(3)
  })

  it('category filter narrows events to matching category', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Vortrag'))
    expect(result.current.filteredEvents).toHaveLength(1)
    expect(result.current.filteredEvents[0].categories).toContain('Vortrag')
  })

  it('Jugend filter returns only Jugend events', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Jugend'))
    expect(result.current.filteredEvents.every((e) => e.categories.includes('Jugend'))).toBe(true)
  })

  it('switching back to Alle shows all events again', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Gebet'))
    act(() => result.current.setFilter('Alle'))
    expect(result.current.filteredEvents).toHaveLength(3)
  })

  it('setFilter updates activeFilter', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Kurs'))
    expect(result.current.activeFilter).toBe('Kurs')
  })

  it('unknown category filter returns empty array', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Kurs'))
    expect(result.current.filteredEvents).toHaveLength(0)
  })

  it('audience filter keeps only events for that audience', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setAudienceFilter('Nur Schwestern'))
    expect(result.current.filteredEvents.map((e) => e.title)).toEqual(['Islamvortrag'])
  })

  it('audience filter narrows the category filter instead of replacing it', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Spende'))
    act(() => result.current.setAudienceFilter('Nur Schwestern'))
    expect(result.current.activeFilter).toBe('Spende')
    expect(result.current.filteredEvents.map((e) => e.title)).toEqual(['Islamvortrag'])
  })

  it('clearing the audience filter restores the category results', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Spende'))
    act(() => result.current.setAudienceFilter('Nur Brüder'))
    expect(result.current.filteredEvents).toHaveLength(0)
    act(() => result.current.setAudienceFilter(null))
    expect(result.current.filteredEvents.map((e) => e.title)).toEqual(['Islamvortrag', 'Jugendtreff'])
  })

  it('default audienceFilter is null', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.audienceFilter).toBeNull()
  })

  it('error is null on successful load', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toBeNull()
  })

  it('query filters by title', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setQuery('freitag'))
    expect(result.current.filteredEvents).toHaveLength(1)
    expect(result.current.filteredEvents[0].title).toBe('Freitagsgebet')
  })

  it('query filters by address', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setQuery('islamzentrum'))
    expect(result.current.filteredEvents).toHaveLength(1)
    expect(result.current.filteredEvents[0].address).toBe('Islamzentrum')
  })

  it('query filters by category', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setQuery('jugend'))
    expect(result.current.filteredEvents).toHaveLength(1)
    expect(result.current.filteredEvents[0].categories).toContain('Jugend')
  })

  it('empty query shows all events', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setQuery('freitag'))
    act(() => result.current.setQuery(''))
    expect(result.current.filteredEvents).toHaveLength(3)
  })

  it('Heute filter returns only today\'s events', async () => {
    const { result } = renderHook(() => useEvents())
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.setFilter('Heute'))
    result.current.filteredEvents.forEach((e) => {
      const d = new Date(e.startTime)
      const now = new Date()
      expect(d.getFullYear()).toBe(now.getFullYear())
      expect(d.getMonth()).toBe(now.getMonth())
      expect(d.getDate()).toBe(now.getDate())
    })
  })
})
