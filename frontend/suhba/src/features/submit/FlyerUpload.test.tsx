import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FlyerUpload } from './FlyerUpload'

const poster = (): File => new File([new Uint8Array(32)], 'poster.jpg', { type: 'image/jpeg' })

describe('FlyerUpload', () => {
  beforeEach(() => {
    vi.stubGlobal('createImageBitmap', undefined)
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('offers the photo picker before anything is chosen', () => {
    render(<FlyerUpload />)

    expect(screen.getByRole('button', { name: /foto auswählen/i })).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows a preview and a caption field once a photo is picked', async () => {
    render(<FlyerUpload />)

    await userEvent.upload(screen.getByLabelText(/foto auswählen/i), poster())

    expect(screen.getByRole('img', { name: /gewähltes plakat/i })).toHaveAttribute('src', 'blob:preview')
    expect(screen.getByLabelText(/hinweis zum plakat/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /flyer senden/i })).toBeInTheDocument()
  })

  it('uploads the photo with its caption and confirms', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true } as Response)
    vi.stubGlobal('fetch', fetchMock)
    render(<FlyerUpload />)

    await userEvent.upload(screen.getByLabelText(/foto auswählen/i), poster())
    await userEvent.type(screen.getByLabelText(/hinweis zum plakat/i), 'Samstag 18 Uhr')
    await userEvent.click(screen.getByRole('button', { name: /flyer senden/i }))

    expect(await screen.findByText(/jazak allahu khayran/i)).toBeInTheDocument()
    const body = fetchMock.mock.calls[0][1].body as FormData
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/v1\/flyers$/)
    expect(body.get('photo')).toBeInstanceOf(Blob)
    expect(body.get('caption')).toBeInstanceOf(Blob)
  })

  it('reports a failed upload instead of pretending it worked', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 } as Response))
    render(<FlyerUpload />)

    await userEvent.upload(screen.getByLabelText(/foto auswählen/i), poster())
    await userEvent.click(screen.getByRole('button', { name: /flyer senden/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/nicht geklappt/i)
    expect(screen.queryByText(/jazak allahu khayran/i)).not.toBeInTheDocument()
  })
})
