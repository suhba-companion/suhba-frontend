import { render, screen, fireEvent } from '@testing-library/react'
import { Modal } from '@components/Modal'

describe('Modal', () => {
  const onClose = vi.fn()

  beforeEach(() => {
    onClose.mockClear()
  })

  it('renders the title', () => {
    render(<Modal title="Test Modal" onClose={onClose}><div>Content</div></Modal>)
    expect(screen.getByText('Test Modal')).toBeInTheDocument()
  })

  it('renders children', () => {
    render(<Modal title="Modal" onClose={onClose}><div>Inner content</div></Modal>)
    expect(screen.getByText('Inner content')).toBeInTheDocument()
  })

  it('shows close button with aria-label', () => {
    render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    expect(screen.getByRole('button', { name: 'Schließen' })).toBeInTheDocument()
  })

  it('calls onClose when close button is clicked', () => {
    render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    fireEvent.click(screen.getByRole('button', { name: 'Schließen' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('sits at the bottom edge as a sheet unless told otherwise', () => {
    const { container } = render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    const panel = container.querySelector('[data-placement]') as HTMLElement
    expect(panel.dataset.placement).toBe('sheet')
    expect(panel.parentElement?.className).toContain('items-end')
  })

  it('stands centred with room on every side when asked to', () => {
    const { container } = render(
      <Modal title="Modal" onClose={onClose} placement="center"><div /></Modal>,
    )
    const panel = container.querySelector('[data-placement]') as HTMLElement
    expect(panel.dataset.placement).toBe('center')
    expect(panel.className).toContain('rounded-2xl')
    expect(panel.className).not.toContain('rounded-t-2xl')
    const outer = panel.parentElement as HTMLElement
    expect(outer.className).toContain('items-center')
    expect(outer.className).not.toContain('items-end')
  })

  it('calls onClose when backdrop is clicked', () => {
    const { container } = render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    const backdrop = container.querySelector('[aria-hidden="true"]') as HTMLElement
    fireEvent.click(backdrop)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('does not call onClose when the backdrop is swiped', () => {
    // Ein Scrollversuch, der neben dem Sheet beginnt, darf es nicht schließen —
    // der Browser feuert nach dem Wisch trotzdem ein click.
    const { container } = render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    const backdrop = container.querySelector('[aria-hidden="true"]') as HTMLElement
    fireEvent.pointerDown(backdrop, { clientX: 100, clientY: 300 })
    fireEvent.pointerUp(backdrop, { clientX: 104, clientY: 140 })
    fireEvent.click(backdrop)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('still closes on a tap that barely moves', () => {
    const { container } = render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    const backdrop = container.querySelector('[aria-hidden="true"]') as HTMLElement
    fireEvent.pointerDown(backdrop, { clientX: 100, clientY: 300 })
    fireEvent.pointerUp(backdrop, { clientX: 102, clientY: 303 })
    fireEvent.click(backdrop)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('locks the scroll container the app actually scrolls in', () => {
    // document.body allein genügt nicht: gescrollt wird in <main>.
    const main = document.createElement('main')
    main.style.overflow = 'auto'
    document.body.appendChild(main)

    const { unmount } = render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    expect(main.style.overflow).toBe('hidden')
    expect(document.body.style.overflow).toBe('hidden')

    unmount()
    expect(main.style.overflow).toBe('auto')
    main.remove()
  })

  it('calls onClose when Escape key is pressed', () => {
    render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('does not call onClose when non-Escape key is pressed', () => {
    render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    fireEvent.keyDown(document, { key: 'Enter' })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('removes event listener when unmounted', () => {
    const { unmount } = render(<Modal title="Modal" onClose={onClose}><div /></Modal>)
    unmount()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })
})
