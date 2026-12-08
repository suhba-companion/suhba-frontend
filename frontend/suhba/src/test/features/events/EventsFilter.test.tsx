import { render, screen, fireEvent } from '@testing-library/react'
import { EventsFilter } from '@features/events/EventsFilter'

const defaultProps = {
  activeFilter: 'Alle' as const,
  onSetFilter: vi.fn(),
  activeAudience: null,
  onSetAudience: vi.fn(),
  activeLanguage: null,
  onSetLanguage: vi.fn(),
  onReset: vi.fn(),
  onApply: vi.fn(),
}

describe('EventsFilter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders time filter options: Alle, Heute, Diese Woche', () => {
    render(<EventsFilter {...defaultProps} />)
    expect(screen.getByText('Alle')).toBeInTheDocument()
    expect(screen.getByText('Heute')).toBeInTheDocument()
    expect(screen.getByText('Diese Woche')).toBeInTheDocument()
  })

  it('renders a pill for every event language', () => {
    render(<EventsFilter {...defaultProps} />)
    expect(screen.getByText('Deutsch')).toBeInTheDocument()
    expect(screen.getByText('Englisch')).toBeInTheDocument()
    expect(screen.getByText('Arabisch')).toBeInTheDocument()
  })

  it('picking a language reports it, picking it again clears it', () => {
    const { rerender } = render(<EventsFilter {...defaultProps} />)
    fireEvent.click(screen.getByText('Arabisch'))
    expect(defaultProps.onSetLanguage).toHaveBeenCalledWith('Arabisch')
    rerender(<EventsFilter {...defaultProps} activeLanguage="Arabisch" />)
    fireEvent.click(screen.getByText('Arabisch'))
    expect(defaultProps.onSetLanguage).toHaveBeenLastCalledWith(null)
  })

  it('renders category filter options', () => {
    render(<EventsFilter {...defaultProps} />)
    expect(screen.getByText('Gebet')).toBeInTheDocument()
    expect(screen.getByText('Vortrag')).toBeInTheDocument()
    expect(screen.getByText('Kurs')).toBeInTheDocument()
    expect(screen.getByText('Community')).toBeInTheDocument()
    expect(screen.getByText('Jugend')).toBeInTheDocument()
    expect(screen.getByText('Sport')).toBeInTheDocument()
    expect(screen.getByText('Spende')).toBeInTheDocument()
  })

  it('renders audience filter options', () => {
    render(<EventsFilter {...defaultProps} />)
    expect(screen.getByText('Nur Schwestern')).toBeInTheDocument()
    expect(screen.getByText('Nur Brüder')).toBeInTheDocument()
  })

  it('calls onSetAudience with the audience when its pill is clicked', () => {
    render(<EventsFilter {...defaultProps} />)
    fireEvent.click(screen.getByText('Nur Schwestern'))
    expect(defaultProps.onSetAudience).toHaveBeenCalledWith('Nur Schwestern')
  })

  it('clicking the active audience pill clears it', () => {
    render(<EventsFilter {...defaultProps} activeAudience="Nur Brüder" />)
    fireEvent.click(screen.getByText('Nur Brüder'))
    expect(defaultProps.onSetAudience).toHaveBeenCalledWith(null)
  })

  it('renders Zurücksetzen and Anwenden buttons', () => {
    render(<EventsFilter {...defaultProps} />)
    expect(screen.getByText('Zurücksetzen')).toBeInTheDocument()
    expect(screen.getByText('Anwenden')).toBeInTheDocument()
  })

  it('calls onSetFilter with correct value when time pill clicked', () => {
    render(<EventsFilter {...defaultProps} />)
    fireEvent.click(screen.getByText('Heute'))
    expect(defaultProps.onSetFilter).toHaveBeenCalledWith('Heute')
  })

  it('calls onSetFilter with category when category pill clicked', () => {
    render(<EventsFilter {...defaultProps} />)
    fireEvent.click(screen.getByText('Vortrag'))
    expect(defaultProps.onSetFilter).toHaveBeenCalledWith('Vortrag')
  })

  it('calls onReset when Zurücksetzen is clicked', () => {
    render(<EventsFilter {...defaultProps} />)
    fireEvent.click(screen.getByText('Zurücksetzen'))
    expect(defaultProps.onReset).toHaveBeenCalledTimes(1)
  })

  it('calls onApply when Anwenden is clicked', () => {
    render(<EventsFilter {...defaultProps} />)
    fireEvent.click(screen.getByText('Anwenden'))
    expect(defaultProps.onApply).toHaveBeenCalledTimes(1)
  })

  it('active filter pill has active styling class', () => {
    render(<EventsFilter {...defaultProps} activeFilter="Heute" />)
    const heut = screen.getByText('Heute')
    expect(heut.className).toContain('bg-moss')
  })

  it('inactive filter pills do not have active styling', () => {
    render(<EventsFilter {...defaultProps} activeFilter="Heute" />)
    const alle = screen.getByText('Alle')
    expect(alle.className).not.toContain('bg-moss')
  })
})
