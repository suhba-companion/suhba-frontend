import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AzkarPage } from './AzkarPage'
import { AZKAR_SABAH } from '../../data/azkarSabah'
import { AZKAR_MASA } from '../../data/azkarMasa'
import { DHIKR_LIST } from '../../data/dhikr'

const card = (name: RegExp): HTMLElement => screen.getByRole('tab', { name })

describe('AzkarPage', () => {
  it('renders a card for each of the three collections', () => {
    render(<AzkarPage />)
    expect(screen.getAllByRole('tab')).toHaveLength(3)
    expect(card(/azkar sabah/i)).toBeInTheDocument()
    expect(card(/azkar masa/i)).toBeInTheDocument()
    expect(card(/dhikr/i)).toBeInTheDocument()
  })

  it('shows the sabah list on load', () => {
    render(<AzkarPage />)
    expect(card(/azkar sabah/i)).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel', { name: /azkar sabah/i })).toBeInTheDocument()
    expect(screen.getByText(AZKAR_SABAH[0].title)).toBeInTheDocument()
  })

  it('switches to the evening list', async () => {
    render(<AzkarPage />)
    await userEvent.click(card(/azkar masa/i))
    expect(screen.getByRole('tabpanel', { name: /azkar masa/i })).toBeInTheDocument()
    expect(screen.getByText(AZKAR_MASA[0].title)).toBeInTheDocument()
  })

  it('switches to the dhikr list', async () => {
    render(<AzkarPage />)
    await userEvent.click(card(/dhikr/i))
    expect(screen.getByRole('tabpanel', { name: /dhikr/i })).toBeInTheDocument()
    expect(screen.getByText(DHIKR_LIST[0].title)).toBeInTheDocument()
  })

  it('opens the counter from a card', async () => {
    render(<AzkarPage />)
    await userEvent.click(
      screen.getByRole('button', { name: new RegExp(`${AZKAR_SABAH[0].title} zählen`) }),
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
