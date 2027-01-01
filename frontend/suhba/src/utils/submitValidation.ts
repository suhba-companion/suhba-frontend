import i18next from 'i18next'

/**
 * Die `@Size`-Obergrenzen der Backend-DTOs, gespiegelt für die Formulare.
 *
 * Warum sie hier noch einmal stehen: Das Formular hat sie bisher nicht geprüft. Wer eine
 * lange Ankündigung in die Beschreibung kopiert hat, bekam vom Backend ein 400 mit
 * „description: Größe muss zwischen 0 und 5000 sein" — und auf dem Bildschirm nur
 * „Etwas ist schiefgelaufen", ohne Hinweis, welches Feld gemeint ist. Zu lang ist ein
 * Tippfehler, kein Serverfehler: er gehört ans Feld, bevor abgeschickt wird.
 *
 * Ändert sich eine Grenze im DTO, gehört sie hier mitgezogen.
 */
export const MAX_LENGTH = {
  title: 200,
  name: 200,
  /** Events: `EventDto.description`, Spalte ist TEXT. */
  description: 10_000,
  /** Gebetsorte und Betriebe: beide `VARCHAR(5000)` seit V58. */
  placeDescription: 5000,
  address: 300,
  district: 50,
  organizer: 200,
  contactInfo: 200,
  openingHours: 255,
  jumaTime: 200,
  phone: 50,
  url: 500,
} as const

/** Die Meldung fürs Feld, oder `undefined`, wenn die Länge passt. */
export function lengthError(value: string, max: number): string | undefined {
  return value.trim().length > max
    ? i18next.t('submit.tooLong', { max, count: value.trim().length })
    : undefined
}

/**
 * Die Begründung aus einer fehlgeschlagenen Antwort: das Backend antwortet mit
 * `{"error": "..."}`, und genau dieser Satz hilft der Nutzerin weiter. Ohne ihn bleibt
 * nur „Etwas ist schiefgelaufen", und niemand weiß, was zu ändern wäre.
 */
export async function apiErrorMessage(res: Response): Promise<string | null> {
  try {
    const body: unknown = await res.json()
    if (body !== null && typeof body === 'object' && 'error' in body) {
      const message = (body as { error: unknown }).error
      if (typeof message === 'string' && message.trim() !== '') return message.trim()
    }
  } catch {
    /* keine JSON-Antwort — dann bleibt es beim allgemeinen Text */
  }
  return null
}
