import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AzkarCard } from './AzkarCard'
import type { Dhikr } from '../../types'

const MOCK_DHIKR: Dhikr = {
  id: 'dhikr-1',
  ar: 'سُبْحَانَ اللّهِ',
  latin: 'Subḥānallāh',
  de: 'Gepriesen sei Allah',
  count: '33×',
  title: 'Tasbīḥ',
  when: 'nach jedem Pflichtgebet',
  source: 'Muslim 597',
  grading: 'Sahih',
}

describe('AzkarCard', () => {
  it('renders Arabic text', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('سُبْحَانَ اللّهِ')).toBeInTheDocument()
  })

  it('renders transliteration', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('Subḥānallāh')).toBeInTheDocument()
  })

  it('renders English meaning', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('Gepriesen sei Allah')).toBeInTheDocument()
  })

  it('renders count badge', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('33×')).toBeInTheDocument()
  })

  it('count badge has accessible label', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByLabelText(/33× Wiederholungen/)).toBeInTheDocument()
  })

  it('Arabic text has dir=rtl and lang=ar', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    const el = screen.getByText('سُبْحَانَ اللّهِ')
    expect(el).toHaveAttribute('dir', 'rtl')
    expect(el).toHaveAttribute('lang', 'ar')
  })

  it('renders the occasion title', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('Tasbīḥ')).toBeInTheDocument()
  })

  it('renders source and grading', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.getByText('Muslim 597 · Sahih')).toBeInTheDocument()
  })

  it('has no counter button without onSelect', () => {
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} /></ul>)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('opens the counter only from the counter button, not from the card', async () => {
    const onSelect = vi.fn()
    render(<ul><AzkarCard dhikr={MOCK_DHIKR} onSelect={onSelect} /></ul>)

    await userEvent.click(screen.getByText('سُبْحَانَ اللّهِ'))
    expect(onSelect).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: /Tasbīḥ zählen/ }))
    expect(onSelect).toHaveBeenCalledWith(MOCK_DHIKR)
  })
})
