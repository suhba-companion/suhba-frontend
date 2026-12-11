// Azkar und Duas stammen aus Suhba_Azkar_Duas_Alltag_bereinigt.xlsx. Die Tabelle
// führt nur Belegtes: alles hier steht im Qur'an oder ist sahih, hasan reicht
// nicht. `source` und `grading` tragen diesen Beleg bis in die Karte.
export interface Dhikr {
  id: string;
  // Anlass, z. B. "Sayyid al-Istighfār" oder "Nach dem Aufwachen". Titel, die
  // nur der Anfang der Umschrift wären, ersetzt der Importer durch einen
  // deutschen (scripts/azkar-import/titles.json).
  title: string;
  ar: string;
  latin: string;
  de: string;
  // Wie oft am Stück, als Anzeige: "1×", "3×", "100×". Der Zähler liest die Zahl daraus.
  count: string;
  // Der volle Zeitpunkt aus der Tabelle, z. B. "3x morgens, 3x abends".
  when?: string;
  // Hadith-Nummer nach gängiger Zählung oder Sure:Vers. Pflicht — ohne Beleg
  // nimmt der Importer den Eintrag gar nicht erst auf.
  source: string;
  // Nur bei Hadithen: ein Qur'an-Vers wird nicht eingestuft, da sagt die Quelle
  // schon alles. Bei Qur'an-Einträgen fehlt das Feld deshalb.
  grading?: string;
  // Der belegende Hadith in Worten, gesetzt nach dem arabischen Original in
  // scripts/azkar-import/hadith_texts.json. Fehlt, wo der Beleg kein Hadith ist
  // oder die Ausgabe ihn nicht führt.
  hadith?: string;
  // Tugend oder Hinweis zur Ausführung.
  note?: string;
  // Englische Entsprechungen. Optional, weil nur die Felder übersetzt sind, die
  // auf einer Karte stehen — fehlt eines, zeigt die Karte den deutschen Text.
  titleEn?: string;
  en?: string;
  whenEn?: string;
  gradingEn?: string;
  hadithEn?: string;
  noteEn?: string;
}

export type SpotType = 'Moschee' | 'Gebetsort' | 'Sonstige';

export interface PrayerSpot {
  id: string;
  name: string;
  type: SpotType;
  address: string;
  district: string;
  lat: number;
  lng: number;
  open: boolean;
  jumaTime: string | null;
  jumaTimeSummer?: string;
  jumaTimeWinter?: string;
  wudu: boolean;
  sisters: boolean;
  parking: boolean;
  hijab?: boolean;
  prayerClothes?: boolean;
  openingHours?: string;
  language?: string;
  verified?: boolean;
  distanceKm?: number;
}

export type BusinessType =
  | 'Restaurant'
  | 'Café'
  | 'Metzgerei'
  | 'Lebensmittel'
  | 'Sonstige';

export type CertStatus =
  | 'HMA-Zertifiziert'
  | 'Selbst-zertifiziert'
  | 'Muslim-Owned';

export interface HalalBusiness {
  id: string;
  name: string;
  type: BusinessType;
  address: string;
  district: string;
  lat: number;
  lng: number;
  phone?: string;
  website?: string;
  openingHours?: string;
  certStatus: CertStatus;
  rating?: number;
  featured: boolean;
  parking?: boolean;
  distanceKm?: number;
}

export interface FeedEvent {
  id: string;
  title: string;
  location?: string;
  address?: string;
  district?: string;
  distanceKm?: number;
  tag: string;
  time: string;
  kind?: 'spot' | 'halal' | 'event';
  lat?: number;
  lng?: number;
}

export type EventCategory =
  | 'Gebet'
  | 'Vortrag'
  | 'Kurs'
  | 'Workshop'
  | 'Community'
  | 'Jugend'
  | 'Sport'
  | 'Spende'
  | 'Neue Muslime'
  | 'Sonstige';

// A flyer often announces a start as a prayer ("nach dem Maghrib-Gebet") rather than
// a clock time. `startTime` then still holds the resolved instant, but the UI shows this.
export type PrayerName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

// Some events are announced as open only to sisters or only to brothers. An event
// open to everyone carries no audience at all, so nothing is shown for it.
export type EventAudience = 'Nur Schwestern' | 'Nur Brüder';

// The language an event is held in. A lecture in Arabic with German translation
// carries both, so this is a list. An empty list means the announcement did not say.
export type EventLanguage = 'Deutsch' | 'Englisch' | 'Arabisch';

// An event that runs as a series ("jeden Samstag"). `startTime` then carries the next
// occurrence that has not passed yet, not the first one the organiser announced.
export type EventRecurrence = 'Wöchentlich' | 'Zweiwöchentlich' | 'Monatlich';

export interface Event {
  id: string;
  title: string;
  description?: string;
  address: string;
  district: string;
  lat: number;
  lng: number;
  startTime: string;
  endTime?: string;
  startPrayer?: PrayerName;
  recurrence?: EventRecurrence;
  // Inclusive last date the series runs on. Absent means it runs open-ended.
  recurrenceUntil?: string;
  categories: EventCategory[];
  organizer?: string;
  contactInfo?: string;
  isFree: boolean;
  // Entry price in euro cents. Absent means the announcement named no price, which is
  // not the same as free: a ticketed event whose price nobody knows carries none either.
  priceCents?: number;
  // True when priceCents is the cheapest of several tiers, shown as "ab 99 €".
  priceFrom: boolean;
  registrationUrl?: string;
  requiresRegistration: boolean;
  audience?: EventAudience;
  languages: EventLanguage[];
  distanceKm?: number;
}
