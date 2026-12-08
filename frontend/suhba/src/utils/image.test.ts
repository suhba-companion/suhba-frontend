import { downscaleImage } from './image'

const file = (bytes: number, type = 'image/jpeg'): File =>
  new File([new Uint8Array(bytes)], 'poster.jpg', { type })

describe('downscaleImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('returns the original when the browser cannot decode images', async () => {
    vi.stubGlobal('createImageBitmap', undefined)
    const original = file(100)

    expect(await downscaleImage(original)).toBe(original)
  })

  it('returns the original when decoding throws', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('broken')))
    const original = file(100)

    expect(await downscaleImage(original)).toBe(original)
  })

  it('scales the long edge down and keeps the aspect ratio', async () => {
    const { canvas, drawImage } = stubCanvas(new Blob([new Uint8Array(10)], { type: 'image/jpeg' }))
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 3200, height: 1600 }))

    const result = await downscaleImage(file(5000), 1600)

    expect(canvas.width).toBe(1600)
    expect(canvas.height).toBe(800)
    expect(drawImage).toHaveBeenCalled()
    expect(result.type).toBe('image/jpeg')
  })

  it('keeps the original when re-encoding would make it bigger', async () => {
    stubCanvas(new Blob([new Uint8Array(900)], { type: 'image/jpeg' }))
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 100, height: 100 }))
    const original = file(500)

    expect(await downscaleImage(original)).toBe(original)
  })
})

function stubCanvas(output: Blob): { canvas: HTMLCanvasElement; drawImage: ReturnType<typeof vi.fn> } {
  const drawImage = vi.fn()
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({ drawImage }),
    toBlob: (callback: (blob: Blob) => void) => callback(output),
  } as unknown as HTMLCanvasElement

  vi.spyOn(document, 'createElement').mockReturnValue(canvas)
  return { canvas, drawImage }
}
