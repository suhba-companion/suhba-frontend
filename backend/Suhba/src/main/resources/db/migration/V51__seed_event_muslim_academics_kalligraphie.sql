-- "Kalligraphie Workshop" von Muslim Academics, 20.12.2026. Quelle: das Plakat
-- selbst, am 15.12.2026 zweimal über den Foto-Upload der App hereingekommen
-- (App-Einreichung, anonym; dasselbe Plakat, ein Termin).
--
-- Datum und Zeit: Das Plakat nennt "Sonntag, 20 Dezember 2026" und "15:00",
-- also eine echte Uhrzeit und kein `start_prayer`. Der 20.12.2026 ist
-- tatsächlich ein Sonntag. Ein Ende kündigt das Plakat nicht an, deshalb
-- `end_time` NULL. Am 20.12.2026 gilt die Normalzeit, also `+01`.
--
-- Ort: "Dua Center, 1010 Wien", ohne Straße. Adresse und Koordinaten stammen
-- vom bestehenden Eintrag "Dua Center Moschee" (Kantgasse 3, 1010 Wien) in
-- V7__seed_excel_spots.sql, so wie schon in V30 und V40.
--
-- Zielgruppe: Das Plakat nennt keine Einschränkung, also `audience` NULL.
--
-- Eintritt: Das Plakat nennt weder Preis noch Ticket, also `is_free` TRUE.
--
-- Sprache: Das Plakat ist deutsch, eine Sprachangabe macht es aber nicht,
-- also bleibt `event_languages` leer.
--
-- Anmeldung: Das Plakat trägt den Button "Jetzt anmelden", nennt die Adresse
-- dahinter aber nicht. Die einreichende Person hat das Google-Formular in der
-- Bildunterschrift nachgereicht, deshalb steht es in `registration_url`.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Kalligraphie Workshop mit Youssef Shehata',
       'Muslim Academics lädt zum Kalligraphie Workshop ins Dua Center. Geleitet wird der Workshop von Youssef Shehata. Angemeldet wird über das Formular des Veranstalters.',
       'Kantgasse 3, 1010 Wien', '1010 Wien',
       48.2024213, 16.3773561,
       '2026-12-20 15:00:00+01', NULL, NULL,
       'Muslim Academics', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       'https://docs.google.com/forms/d/e/1FAIpQLSflVygjxZnDfYrPKH0MjReDlwvm3GG7S_In0vqj8WHKByUFRA/viewform', true)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, c FROM new_events, UNNEST(ARRAY['CLASS', 'COMMUNITY']) AS c;
