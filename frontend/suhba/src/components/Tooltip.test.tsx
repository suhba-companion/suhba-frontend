import { render, screen } from '@testing-library/react'
import { Tooltip } from './Tooltip'

describe('Tooltip', () => {
  it('renders the label', () => {
    render(<Tooltip label="Tippe zum Zählen"><button type="button" /></Tooltip>)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Tippe zum Zählen')
  })

  it('renders its child', () => {
    render(<Tooltip label="Zählen"><button type="button">Knopf</button></Tooltip>)
    expect(screen.getByRole('button', { name: 'Knopf' })).toBeInTheDocument()
  })

  // Mit einem title-Attribut zeigte der Browser seinen eigenen Tooltip zusätzlich
  // zu diesem — zwei Beschriftungen übereinander auf derselben Schaltfläche.
  it('sets no title attribute that would duplicate the native tooltip', () => {
    const { container } = render(
      <Tooltip label="Tippe zum Zählen"><button type="button" /></Tooltip>,
    )
    expect(container.querySelectorAll('[title]')).toHaveLength(0)
  })

  it('shows on keyboard focus as well as hover', () => {
    render(<Tooltip label="Zählen"><button type="button" /></Tooltip>)
    const tip = screen.getByRole('tooltip')
    expect(tip.className).toContain('group-hover:opacity-100')
    expect(tip.className).toContain('group-focus-within:opacity-100')
  })
})
