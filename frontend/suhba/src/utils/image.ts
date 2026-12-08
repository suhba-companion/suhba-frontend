/**
 * Shrinks a photo before it is uploaded.
 *
 * A phone camera writes 4 MB of poster; the text on it is readable at a fraction of that.
 * Downscaling in the browser keeps the upload quick on mobile data and keeps the backend's
 * flyer queue small, which matters because the posters park in a Postgres behind a
 * three-connection pool.
 *
 * Every failure path returns the original file: a flyer that arrives too big is still a
 * flyer, and the backend has its own limit.
 */
const MAX_EDGE_PX = 1600
const JPEG_QUALITY = 0.82

export async function downscaleImage(file: File, maxEdge: number = MAX_EDGE_PX): Promise<Blob> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') {
    return file
  }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return file
  }

  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) return file
    context.drawImage(bitmap, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
    })
    // A re-encode of an already small photo can come out larger than the original.
    if (!blob || blob.size >= file.size) return file
    return blob
  } catch {
    return file
  } finally {
    bitmap.close?.()
  }
}
