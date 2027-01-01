import { renderHook, act } from '@testing-library/react'
import { useSubmitEvent } from '@features/submit/useSubmitEvent'

type FetchMock = ReturnType<typeof vi.fn>

interface EventPostBody {
  title: string
  categories: string[]
  address: string
  district: string
  startTime: string
  endTime: string | null
  startPrayer: string | null
  recurrence: string | null
  recurrenceUntil: string | null
  registrationUrl: string | null
  requiresRegistration: boolean
  audience: string | null
  latitude: number
  longitude: number
}

/**
 * The hook geocodes the address before posting, so the events request is no
 * longer `calls[0]`. Everything here asserts on the POST, not the lookup.
 */
function eventPost(mockFetch: FetchMock): [string, RequestInit] {
  const calls = mockFetch.mock.calls as Array<[string, RequestInit]>
  const call = calls.find(([url]) => typeof url === 'string' && url.includes('/api/v1/events'))
  if (!call) throw new Error('no POST to /api/v1/events was made')
  return call
}

function eventPostBody(mockFetch: FetchMock): EventPostBody {
  return JSON.parse(String(eventPost(mockFetch)[1].body)) as EventPostBody
}

describe('useSubmitEvent', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('starts with idle status', () => {
    const { result } = renderHook(() => useSubmitEvent())
    expect(result.current.status).toBe('idle')
  })

  it('starts with empty form data', () => {
    const { result } = renderHook(() => useSubmitEvent())
    expect(result.current.data.title).toBe('')
    expect(result.current.data.categories).toEqual([])
    expect(result.current.data.address).toBe('')
    expect(result.current.data.district).toBe('')
    expect(result.current.data.startTime).toBe('')
  })

  it('isFree defaults to false', () => {
    const { result } = renderHook(() => useSubmitEvent())
    expect(result.current.data.isFree).toBe(false)
  })

  it('update changes the specified field', () => {
    const { result } = renderHook(() => useSubmitEvent())
    act(() => result.current.update('title', 'Freitagsgebet'))
    expect(result.current.data.title).toBe('Freitagsgebet')
  })

  it('update clears the error for that field', async () => {
    const { result } = renderHook(() => useSubmitEvent())
    await act(async () => { await result.current.submit() })
    expect(result.current.errors.title).toBeDefined()
    act(() => result.current.update('title', 'My Title'))
    expect(result.current.errors.title).toBeUndefined()
  })

  it('update does not affect other fields', () => {
    const { result } = renderHook(() => useSubmitEvent())
    act(() => result.current.update('title', 'Event'))
    expect(result.current.data.address).toBe('')
  })

  it('submit with empty form sets validation errors for all required fields', async () => {
    const { result } = renderHook(() => useSubmitEvent())
    await act(async () => { await result.current.submit() })
    expect(result.current.errors.title).toBeDefined()
    expect(result.current.errors.categories).toBeDefined()
    expect(result.current.errors.address).toBeDefined()
    expect(result.current.errors.district).toBeDefined()
    expect(result.current.errors.startTime).toBeDefined()
  })

  it('submit with validation errors does not change status to loading', async () => {
    const { result } = renderHook(() => useSubmitEvent())
    await act(async () => { await result.current.submit() })
    expect(result.current.status).toBe('idle')
  })

  it('submit with valid data sets status to success', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    })
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Gebet'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
    })
    await act(async () => { await result.current.submit() })
    expect(result.current.status).toBe('success')
  })

  it('submit with valid data calls POST /api/v1/events', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Gebet'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
    })
    await act(async () => { await result.current.submit() })
    expect(mockFetch).toHaveBeenCalledTimes(2) // geocode, then POST
    const [url, opts] = eventPost(mockFetch)
    expect(url).toContain('/events')
    expect(opts.method).toBe('POST')
  })

  it('sends the entered time as the matching instant, not as UTC wall-clock', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Gebet'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
      result.current.update('endTime', '2026-06-01T14:00')
    })
    await act(async () => { await result.current.submit() })
    const body = eventPostBody(mockFetch)
    expect(new Date(body.startTime).getTime()).toBe(new Date('2026-06-01T12:00').getTime())
    expect(new Date(body.endTime!).getTime()).toBe(new Date('2026-06-01T14:00').getTime())
  })

  it('sends no start prayer by default', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Gebet'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
    })
    await act(async () => { await result.current.submit() })
    expect(eventPostBody(mockFetch).startPrayer).toBeNull()
  })

  it('sends the chosen prayer as its backend enum', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Vortrag')
      result.current.update('categories', ['Vortrag'])
      result.current.update('address', 'Stöbergasse 5')
      result.current.update('district', '1050 Wien')
      result.current.update('startTime', '2026-10-16T12:00')
      result.current.selectStartPrayer('Maghrib')
    })
    await act(async () => { await result.current.submit() })
    expect(eventPostBody(mockFetch).startPrayer).toBe('MAGHRIB')
  })

  it('clears an entered end time when a start prayer is chosen', () => {
    const { result } = renderHook(() => useSubmitEvent())
    act(() => result.current.update('endTime', '2026-10-16T20:00'))
    act(() => result.current.selectStartPrayer('Maghrib'))
    expect(result.current.data.endTime).toBe('')
  })

  it('keeps the date when switching back to an exact time', () => {
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.selectStartPrayer('Isha')
      result.current.update('startTime', '2026-10-16T12:00')
    })
    act(() => result.current.selectStartPrayer(''))
    expect(result.current.data.startPrayer).toBe('')
    expect(result.current.data.startTime).toBe('2026-10-16T12:00')
  })

  it('keeps a description over the backend cap at the field instead of posting it', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'MÖH Community Abend')
      result.current.update('categories', ['Community'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1070 Wien')
      result.current.update('startTime', '2027-01-15T18:00')
      result.current.update('description', 'x'.repeat(10_001))
    })
    await act(async () => { await result.current.submit() })

    expect(result.current.errors.description).toContain('10000')
    expect(result.current.status).toBe('idle')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('shows the reason the server gave instead of a nameless failure', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ error: 'No prayer times for 2028-01-15, cannot resolve MAGHRIB' }),
    })
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Gebet'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2028-01-15T18:00')
    })
    await act(async () => { await result.current.submit() })

    expect(result.current.status).toBe('error')
    expect(result.current.errorDetail).toContain('No prayer times')
  })

  it('submit with server error sets status to error', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 })
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Gebet'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
    })
    await act(async () => { await result.current.submit() })
    expect(result.current.status).toBe('error')
  })

  it('can toggle isFree to true', () => {
    const { result } = renderHook(() => useSubmitEvent())
    act(() => result.current.update('isFree', true))
    expect(result.current.data.isFree).toBe(true)
  })

  it('sends the registration link normalised to an absolute https url', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Vortrag'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
      result.current.update('registrationUrl', 'eventbrite.com/e/123')
    })
    await act(async () => { await result.current.submit() })
    const body = eventPostBody(mockFetch)
    expect(body.registrationUrl).toBe('https://eventbrite.com/e/123')
    expect(body.categories).toEqual(['LECTURE'])
  })

  it('rejects a registration link that is not an http(s) url', async () => {
    const mockFetch = vi.fn()
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Kurs'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
      result.current.update('registrationUrl', 'javascript:alert(1)')
    })
    await act(async () => { await result.current.submit() })
    expect(result.current.errors.registrationUrl).toBeDefined()
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('sends null when no registration link was entered', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Gebet'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
    })
    await act(async () => { await result.current.submit() })
    expect(eventPostBody(mockFetch).registrationUrl).toBeNull()
  })

  it('sends the picked audience as the backend enum', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Kurs'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
      result.current.update('audience', 'Nur Schwestern')
    })
    await act(async () => { await result.current.submit() })
    expect(eventPostBody(mockFetch).audience).toBe('SISTERS_ONLY')
  })

  it('sends a null audience when the event is open to everyone', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Kurs'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
    })
    await act(async () => { await result.current.submit() })
    expect(eventPostBody(mockFetch).audience).toBeNull()
  })

  it('sends requiresRegistration when the checkbox is ticked', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Kurs'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
      result.current.update('requiresRegistration', true)
    })
    await act(async () => { await result.current.submit() })
    const body = eventPostBody(mockFetch)
    expect(body.requiresRegistration).toBe(true)
    expect(body.registrationUrl).toBeNull()
  })

  it('sends every picked category', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      result.current.update('title', 'Test Event')
      result.current.update('categories', ['Gebet', 'Jugend'])
      result.current.update('address', 'Teststraße 1')
      result.current.update('district', '1010 Wien')
      result.current.update('startTime', '2026-06-01T12:00')
    })
    await act(async () => { await result.current.submit() })
    expect(eventPostBody(mockFetch).categories).toEqual(['PRAYER', 'YOUTH'])
  })

  it('errors starts as empty object', () => {
    const { result } = renderHook(() => useSubmitEvent())
    expect(Object.keys(result.current.errors)).toHaveLength(0)
  })
  // ── Recurring series ────────────────────────────────────────────────────────

  const fillValid = (result: { current: ReturnType<typeof useSubmitEvent> }): void => {
    result.current.update('title', 'Quran-Kreis')
    result.current.update('categories', ['Kurs'])
    result.current.update('address', 'Teststraße 1')
    result.current.update('district', '1010 Wien')
    result.current.update('startTime', '2026-06-06T18:00')
  }

  it('sends no recurrence by default', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => fillValid(result))
    await act(async () => { await result.current.submit() })
    const body = eventPostBody(mockFetch)
    expect(body.recurrence).toBeNull()
    expect(body.recurrenceUntil).toBeNull()
  })

  it('sends the picked pattern as the backend enum', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      fillValid(result)
      result.current.selectRecurrence('Zweiwöchentlich')
    })
    await act(async () => { await result.current.submit() })
    expect(eventPostBody(mockFetch).recurrence).toBe('BIWEEKLY')
  })

  it('sends an open-ended series with no end date', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      fillValid(result)
      result.current.selectRecurrence('Wöchentlich')
    })
    await act(async () => { await result.current.submit() })
    const body = eventPostBody(mockFetch)
    expect(body.recurrence).toBe('WEEKLY')
    expect(body.recurrenceUntil).toBeNull()
  })

  it('sends the end date of a series that stops', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      fillValid(result)
      result.current.selectRecurrence('Wöchentlich')
    })
    act(() => result.current.update('recurrenceUntil', '2026-12-31'))
    await act(async () => { await result.current.submit() })
    expect(eventPostBody(mockFetch).recurrenceUntil).toBe('2026-12-31')
  })

  it('drops an end date that was entered before falling back to a one-off', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      fillValid(result)
      result.current.selectRecurrence('Wöchentlich')
    })
    act(() => result.current.update('recurrenceUntil', '2026-12-31'))
    act(() => result.current.selectRecurrence(''))
    expect(result.current.data.recurrenceUntil).toBe('')
    await act(async () => { await result.current.submit() })
    expect(eventPostBody(mockFetch).recurrenceUntil).toBeNull()
  })

  it('rejects a series that ends before its first occurrence', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      fillValid(result)
      result.current.selectRecurrence('Wöchentlich')
    })
    act(() => result.current.update('recurrenceUntil', '2026-06-05'))
    await act(async () => { await result.current.submit() })
    expect(result.current.errors.recurrenceUntil).toBeDefined()
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('accepts a series that ends on the day it starts', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({}) })
    global.fetch = mockFetch
    const { result } = renderHook(() => useSubmitEvent())
    act(() => {
      fillValid(result)
      result.current.selectRecurrence('Wöchentlich')
    })
    act(() => result.current.update('recurrenceUntil', '2026-06-06'))
    await act(async () => { await result.current.submit() })
    expect(result.current.errors.recurrenceUntil).toBeUndefined()
    expect(result.current.status).toBe('success')
  })
})
