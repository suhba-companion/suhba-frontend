import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { AdminDashboardPage } from '@features/admin/AdminDashboardPage'
import type { PendingEvent } from '@services/adminService'

vi.mock('@services/adminService', () => ({
  adminService: {
    allPrayerSpots: vi.fn(),
    allHalalSpots: vi.fn(),
    allEvents: vi.fn(),
  },
}))

import { adminService } from '@services/adminService'

const DAY = 24 * 60 * 60 * 1000

function buildEvent(overrides: Partial<PendingEvent> = {}): PendingEvent {
  return {
    id: 1,
    title: 'Fajr Club',
    description: null,
    address: 'Kantgasse 3, 1010 Wien',
    district: '1010 Wien',
    // Months in the past: the anchor of a series is its first occurrence.
    startTime: new Date(Date.now() - 60 * DAY).toISOString(),
    endTime: null,
    startPrayer: null,
    recurrence: 'WEEKLY',
    recurrenceUntil: null,
    nextOccurrence: new Date(Date.now() + 3 * DAY).toISOString(),
    categories: ['PRAYER'],
    organizer: 'Mizan Collective und Muslim Space',
    contactInfo: null,
    isFree: true,
    priceCents: null,
    priceFrom: null,
    requiresRegistration: null,
    audience: null,
    status: 'APPROVED',
    ...overrides,
  }
}

// "Vergangen" is also the label of the date filter button, so the badge is only ever
// read inside the row itself.
function eventRow(title: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(title) })
}

async function renderEventsTab(events: PendingEvent[]): Promise<void> {
  vi.mocked(adminService.allPrayerSpots).mockResolvedValue([])
  vi.mocked(adminService.allHalalSpots).mockResolvedValue([])
  vi.mocked(adminService.allEvents).mockResolvedValue(events)
  render(<AdminDashboardPage username="admin" onLogout={vi.fn()} />)
  await waitFor(() => expect(adminService.allEvents).toHaveBeenCalled())
  fireEvent.click(screen.getByRole('button', { name: /Events/ }))
}

describe('AdminDashboardPage events tab', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('does not mark a running series as past just because its anchor is', async () => {
    await renderEventsTab([buildEvent()])

    expect(screen.getByText('Fajr Club')).toBeInTheDocument()
    expect(within(eventRow('Fajr Club')).queryByText('Vergangen')).not.toBeInTheDocument()
  })

  it('keeps a running series under the upcoming filter', async () => {
    await renderEventsTab([buildEvent()])
    fireEvent.click(screen.getByRole('button', { name: 'Bevorstehend' }))

    expect(screen.getByText('Fajr Club')).toBeInTheDocument()
  })

  it('shows the next occurrence, not the anchor, on the row', async () => {
    const event = buildEvent()
    await renderEventsTab([event])

    const next = new Date(event.nextOccurrence as string).toLocaleDateString('de-AT', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    })
    expect(screen.getByText(new RegExp(next))).toBeInTheDocument()
  })

  it('treats a series without a next occurrence as ended', async () => {
    await renderEventsTab([buildEvent({ nextOccurrence: null })])

    expect(within(eventRow('Fajr Club')).getByText('Vergangen')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bevorstehend' }))
    expect(screen.queryByText('Fajr Club')).not.toBeInTheDocument()
  })

  it('still marks a one-off in the past as past', async () => {
    await renderEventsTab([buildEvent({ recurrence: null, nextOccurrence: null })])

    expect(within(eventRow('Fajr Club')).getByText('Vergangen')).toBeInTheDocument()
  })
})
