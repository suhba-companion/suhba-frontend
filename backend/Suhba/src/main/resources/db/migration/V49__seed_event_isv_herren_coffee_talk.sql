-- "ISV Herren Coffee Talk" der Interkulturellen Studentenvereinigung Wien,
-- 18.12.2026. Quelle: Screenshot des Instagram-Beitrags von @isvwien, am
-- 15.12.2026 über den Foto-Upload der App hereingekommen (App-Einreichung,
-- anonym).
--
-- Datum und Zeit: Das Plakat nennt beides ausdrücklich, 18.12.2026 und 18:00,
-- also eine echte Uhrzeit und kein `start_prayer`. Ein Ende kündigt das Plakat
-- nicht an, deshalb `end_time` NULL. Am 18.12.2026 gilt die Normalzeit, also
-- `+01`.
--
-- Ort: "ISV Lokal, Anschützgasse 8, 1150 Wien". Das ISV Lokal steht noch in
-- keiner Migration, die Koordinaten sind deshalb neu über Nominatim zur
-- Adresse Anschützgasse 8, 1150 Wien bestimmt.
--
-- Zielgruppe: Der Titel sagt "Herren Coffee Talk", also `BROTHERS_ONLY`.
--
-- Eintritt: Das Plakat nennt weder Preis noch Ticket, der Coffee Talk läuft im
-- eigenen Vereinslokal, also `is_free` TRUE.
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
      ('Herren Coffee Talk: Zwischen Selbstoptimierung und Spiritualität',
       'Beim Herren Coffee Talk der ISV Wien spricht Mustafa Isik über das Thema "Zwischen Selbstoptimierung und Spiritualität". Gesprochen wird in gemütlicher Runde bei Kaffee und Tee im ISV Lokal.',
       'Anschützgasse 8, 1150 Wien', '1150 Wien',
       48.1864927, 16.3238686,
       '2026-12-18 18:00:00+01', NULL, NULL,
       'ISV Wien', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, 'BROTHERS_ONLY',
       NULL, false)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, c FROM new_events, UNNEST(ARRAY['LECTURE', 'COMMUNITY']) AS c;
