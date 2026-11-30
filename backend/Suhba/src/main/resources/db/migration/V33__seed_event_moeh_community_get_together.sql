-- Wiener Community Get Together der MÖH Wien.
-- Quelle: Instagram-Story von @moehofficial.
--
-- Das Plakat kündigt "jeden ersten Mittwoch des Monats" an. Trotzdem steht
-- hier bewusst KEIN `recurrence = 'MONTHLY'`:
-- EventServiceImpl.nextOccurrence projiziert MONTHLY mit `anchor.plusMonths()`,
-- also auf denselben Kalendertag des Folgemonats. Aus dem Anker 02.12.2026
-- würde damit der 02.01.2027 - ein Samstag, nicht der erste Mittwoch. Die App
-- würde also ein falsches Datum anzeigen. "Erster Mittwoch im Monat" braucht
-- eine Regel vom Typ "n-ter Wochentag im Monat", die es in V28 nicht gibt.
--
-- Deshalb liegt hier nur der nächste konkrete Termin als Einzelevent. Der
-- Monatsrhythmus steht in der Beschreibung, damit die Info nicht verloren
-- geht, und der Januar-Termin wird nachgetragen (oder die Wiederholungsregel
-- wird erweitert, dann kann diese Zeile zur Serie werden).
--
-- Datum: Der erste Mittwoch im Dezember 2026 ist der 02.12.2026.
--
-- Zeiten: Das Plakat nennt mit 18:30 Uhr einen echten Beginn, deshalb kein
-- `start_prayer`. Ein Ende kündigt es nicht an, also `end_time` NULL.
--
-- Zeitzone: Am 02.12.2026 gilt die Normalzeit, also `+01`.
--
-- Anmeldung: Das Plakat sagt nur "Link zur Anmeldung in der Bio", nennt also
-- keine echte URL. Nach der Regel (nur http/https) bleibt `registration_url`
-- NULL, `requires_registration` ist aber true.
--
-- Koordinaten: Die Althanstraße kommt im Repo noch nicht vor. Adresse neu
-- über Nominatim bestimmt; der Treffer ist das Kolpinghaus Wien-Alsergrund
-- auf Althanstraße 51, was zum Veranstaltungsort "Hari1090" passt.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Wiener Community Get Together',
       'Das Community Get Together der MÖH Wien findet jeden ersten Mittwoch des Monats im Hari1090 statt, dieses Mal am 2. Dezember. Die Anmeldung läuft über den Link in der Instagram-Bio von @moehofficial.',
       'Althanstraße 51, 1090 Wien', '1090 Wien',
       48.2295149, 16.3567164,
       '2026-12-02 18:30:00+01', NULL, NULL,
       'MÖH Wien', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       NULL, true)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, 'COMMUNITY' FROM new_events;
