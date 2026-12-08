const API_BASE = `${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'}/api/v1`

/**
 * Parks a poster photo for review. The backend stores it only until the flyer script
 * pulls it; nothing uploaded here is shown to other readers.
 */
export async function submitFlyer(photo: Blob, caption: string): Promise<void> {
  const form = new FormData()
  form.append('photo', photo, 'flyer.jpg')
  if (caption.trim()) {
    form.append('caption', new Blob([caption.trim()], { type: 'text/plain' }))
  }

  // No Content-Type header: the browser has to add the multipart boundary itself.
  const res = await fetch(`${API_BASE}/flyers`, { method: 'POST', body: form })
  if (!res.ok) throw new Error(`Failed to submit flyer: ${res.status}`)
}
