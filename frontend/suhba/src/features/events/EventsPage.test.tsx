import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EventsPage } from './EventsPage'
import type { Event } from '../../types'

vi.mock('@services/eventService', () => ({
  getUpcomingEvents: vi.fn().mockResolvedValue([
    {
      id: '1', title: 'Freitagsgebet', categories: ['Gebet'], languages: [],
      address: 'Am Bruckhaufen 3', district: '1210 Wien', lat: 48.245, lng: 16.398,
      startTime: '2099-01-01T12:30:00+01:00', isFree: true, priceFrom: false,
      requiresRegistration: false,
    },
  ] as Event[]),
}))

// Die Anmeldung laeuft ueber einen Upload, der im Test nichts zu suchen hat.
vi.mock('../submit/FlyerUpload', () => ({
  FlyerUpload: (): JSX.Element => <div data-testid="flyer-upload" />,
}))

/** Vom Listen-Button bis ins Formular: erst die Gabelung, dann das Formular. */
async function openForm(): Promise<void> {
  await userEvent.click(await screen.findByRole('button', { name: /event vorschlagen/i }))
  await userEvent.click(screen.getByRole('button', { name: /selbst eintragen/i }))
}

describe('EventsPage', () => {
  it('offers a bordered button to suggest an event', async () => {
    render(<EventsPage />)
    const button = await screen.findByRole('button', { name: /event vorschlagen/i })
    expect(button.className).toMatch(/border-primary/)
  })

  it('asks for the way in before showing any fields', async () => {
    render(<EventsPage />)
    await userEvent.click(await screen.findByRole('button', { name: /event vorschlagen/i }))

    expect(screen.getByRole('button', { name: /plakat fotografieren/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /selbst eintragen/i })).toBeInTheDocument()
    expect(screen.queryByRole('form', { name: /event vorschlagen/i })).not.toBeInTheDocument()
  })

  it('reaches the flyer upload without going through the form', async () => {
    render(<EventsPage />)
    await userEvent.click(await screen.findByRole('button', { name: /event vorschlagen/i }))
    await userEvent.click(screen.getByRole('button', { name: /plakat fotografieren/i }))

    expect(screen.getByTestId('flyer-upload')).toBeInTheDocument()
    expect(screen.queryByRole('form', { name: /event vorschlagen/i })).not.toBeInTheDocument()
  })

  it('goes back from a chosen path to the choice', async () => {
    render(<EventsPage />)
    await openForm()
    await userEvent.click(screen.getByRole('button', { name: /^zurück$/i }))

    expect(screen.getByRole('button', { name: /plakat fotografieren/i })).toBeInTheDocument()
  })

  it('opens the submit form in a modal, not as a separate page', async () => {
    render(<EventsPage />)
    expect(screen.queryByRole('form', { name: /event vorschlagen/i })).not.toBeInTheDocument()

    await openForm()

    const form = await screen.findByRole('form', { name: /event vorschlagen/i })
    expect(form).toBeInTheDocument()
    // Die Seite bleibt hinter dem Sheet stehen, das ist der Punkt am Modal.
    // Auf die Kartenliste selbst kann der Test nicht zeigen: sie ist virtualisiert
    // und der Scroll-Container hat in jsdom keine Höhe, also rendert kein Eintrag.
    expect(screen.getByRole('button', { name: /filter/i })).toBeInTheDocument()
  })

  it('groups the form into sections instead of one long column', async () => {
    render(<EventsPage />)
    await openForm()
    for (const section of [/^was$/i, /^wann$/i, /^wo$/i, /für wen/i, /veranstalter/i]) {
      expect(screen.getByRole('heading', { name: section })).toBeInTheDocument()
    }
  })

  it('closes the modal again', async () => {
    render(<EventsPage />)
    await openForm()
    await userEvent.click(screen.getByRole('button', { name: /schließen/i }))
    await waitFor(() =>
      expect(screen.queryByRole('form', { name: /event vorschlagen/i })).not.toBeInTheDocument(),
    )
  })
})
