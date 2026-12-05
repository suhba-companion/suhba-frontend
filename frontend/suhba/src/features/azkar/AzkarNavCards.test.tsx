import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AzkarNavCards } from './AzkarNavCards'
import type { Dhikr } from '../../types'

const listFor = (): Dhikr[] => [
  {
    id: 'x-1',
    title: 'Beispiel',
    ar: 'سُبْحَانَ اللّهِ',
    latin: 'Subḥānallāh',
    de: 'Gepriesen sei Allah',
    count: '1×',
    source: 'Muslim 2691',
    grading: 'Sahih',
  },
]

describe('AzkarNavCards', () => {
  it('renders a card per collection', () => {
    render(<AzkarNavCards activeTab="sabah" setTab={vi.fn()} listFor={listFor} />)
    expect(screen.getByRole('tab', { name: /azkar sabah/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /azkar masa/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /dhikr/i })).toBeInTheDocument()
  })

  it('shows how many entries a collection holds', () => {
    render(<AzkarNavCards activeTab="sabah" setTab={vi.fn()} listFor={listFor} />)
    expect(screen.getAllByText('1 Azkar')).toHaveLength(3)
  })

  it('calls setTab with the clicked collection', async () => {
    const setTab = vi.fn()
    render(<AzkarNavCards activeTab="sabah" setTab={setTab} listFor={listFor} />)
    await userEvent.click(screen.getByRole('tab', { name: /dhikr/i }))
    expect(setTab).toHaveBeenCalledWith('dhikr')
  })

  it('marks only the active card as selected', () => {
    render(<AzkarNavCards activeTab="masa" setTab={vi.fn()} listFor={listFor} />)
    const selected = screen
      .getAllByRole('tab')
      .filter((tab) => tab.getAttribute('aria-selected') === 'true')
    expect(selected).toHaveLength(1)
    expect(selected[0]).toHaveTextContent(/azkar masa/i)
  })
})
