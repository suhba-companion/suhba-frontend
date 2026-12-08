import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HalalNotice } from './HalalNotice'

const TITLE = 'Hinweis zu Halal-Angaben'
const STORAGE_KEY = 'suhba.halal.noticeDismissed'

describe('HalalNotice', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('opens by itself on the first visit and carries the agreed wording', () => {
    render(<HalalNotice />)

    expect(screen.getByRole('heading', { name: TITLE })).toBeInTheDocument()
    expect(screen.getByText(/beruhen auf den Angaben der jeweiligen Restaurants/)).toBeInTheDocument()
    expect(screen.getByText(/Wir sind keine solche Stelle/)).toBeInTheDocument()
    expect(screen.getByText(/Bitte informiere dich selbst/)).toBeInTheDocument()
  })

  it('"Verstanden" closes it without remembering anything', async () => {
    const user = userEvent.setup()
    render(<HalalNotice />)

    await user.click(screen.getByRole('button', { name: 'Verstanden' }))

    expect(screen.queryByRole('heading', { name: TITLE })).not.toBeInTheDocument()
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('ticking "Nicht mehr anzeigen" stores the choice', async () => {
    const user = userEvent.setup()
    render(<HalalNotice />)

    await user.click(screen.getByLabelText('Nicht mehr anzeigen'))
    await user.click(screen.getByRole('button', { name: 'Verstanden' }))

    expect(localStorage.getItem(STORAGE_KEY)).toBe('true')
  })

  it('stays shut on a later visit, and the (i) button still opens it', async () => {
    localStorage.setItem(STORAGE_KEY, 'true')
    const user = userEvent.setup()
    render(<HalalNotice />)

    expect(screen.queryByRole('heading', { name: TITLE })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Hinweis zu Halal-Angaben anzeigen/ }))
    expect(screen.getByRole('heading', { name: TITLE })).toBeInTheDocument()
  })
})
