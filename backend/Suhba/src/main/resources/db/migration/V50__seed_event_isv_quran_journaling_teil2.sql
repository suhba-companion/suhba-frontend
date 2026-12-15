-- "Quran Journaling - Scrapbook", Teil 2, der Interkulturellen
-- Studentenvereinigung Wien, 19.12.2026. Quelle: Screenshots des
-- Instagram-Beitrags von @isvwien, am 12.12.2026 und noch einmal am 15.12.2026
-- über den Foto-Upload der App hereingekommen (App-Einreichung, anonym; zwei
-- Einreichungen desselben Plakats, ein Termin).
--
-- Datum und Zeit: Das Plakat nennt "Samstag, 19 Dezember, 2026" und
-- "Uhrzeit: 16:00", also eine echte Uhrzeit und kein `start_prayer`. Der
-- 19.12.2026 ist tatsächlich ein Samstag. Ein Ende kündigt das Plakat nicht
-- an, deshalb `end_time` NULL. Am 19.12.2026 gilt die Normalzeit, also `+01`.
--
-- Ort: "ISV LOKAL - Anschützgasse 8 1150 Wien". Koordinaten wie in
-- V49__seed_event_isv_herren_coffee_talk.sql über Nominatim bestimmt.
--
-- Zielgruppe: Das Plakat nennt keine Einschränkung, also `audience` NULL.
--
-- Eintritt: Das Plakat nennt weder Preis noch Ticket, also `is_free` TRUE.
--
-- Sprache: Das Plakat ist deutsch, eine Sprachangabe macht es aber nicht,
-- also bleibt `event_languages` leer.
--
-- Anmeldung: Das Plakat verlangt keine und nennt keine URL.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Quran Journaling Teil 2: Surah Ikhlas',
       'Zweiter Teil der Reihe "Quran Journaling - Scrapbook" der ISV Wien unter dem Motto "Quran Journaling - Heilung für die Seele". Vortragende ist Hagar A., BA, gelesen und gestaltet wird diesmal zur Surah Ikhlas.',
       'Anschützgasse 8, 1150 Wien', '1150 Wien',
       48.1864927, 16.3238686,
       '2026-12-19 16:00:00+01', NULL, NULL,
       'ISV Wien', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       NULL, false)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, c FROM new_events, UNNEST(ARRAY['CLASS', 'COMMUNITY']) AS c;
