-- "Charity Winterbazar" von Islamic Relief Österreich, 20.12.2026. Quelle:
-- Screenshot des Instagram-Beitrags von @islamicreliefaustria, am 15.12.2026
-- über den Foto-Upload der App hereingekommen (App-Einreichung, anonym).
--
-- Datum und Zeit: Die Ankündigung nennt "Sonntag, 20.12.2026 - 11:00 - 20:00
-- Uhr", also echte Uhrzeiten und kein `start_prayer`. Hier steht ausnahmsweise
-- auch ein Ende, deshalb ist `end_time` gesetzt. Am 20.12.2026 gilt die
-- Normalzeit, also `+01`.
--
-- Ort: Die Ankündigung nennt nur "Dahab Event Center, 1210 Wien" ohne Straße.
-- Das Dahab Event Center steht in keiner Migration und ist weder über
-- Nominatim noch über eine Websuche auffindbar; die Adresse Brünner Straße
-- 240, 1210 Wien hat die Nutzerin nachgereicht. Koordinaten dazu neu über
-- Nominatim bestimmt.
--
-- Zielgruppe: Die Ankündigung lädt ausdrücklich die ganze Familie ein, also
-- `audience` NULL.
--
-- Eintritt: Die Ankündigung nennt keinen Eintritt, verkauft wird am Bazar
-- selbst (Essen, Kuchen, Parfums, Kleidung, Schmuck). `is_free` TRUE bezieht
-- sich auf den Eintritt; dass die Einnahmen in die Winterhilfe in Gaza gehen,
-- steht in der Beschreibung.
--
-- Sprache: Die Ankündigung ist deutsch, eine Sprachangabe macht sie aber
-- nicht, also bleibt `event_languages` leer.
--
-- Anmeldung: Die Ankündigung verlangt keine und nennt keine URL.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Charity Winterbazar für die Winterhilfe in Gaza',
       'Islamic Relief Österreich lädt die ganze Familie zum Charity Winterbazar ins Dahab Event Center: halal chinesisches Essen, Matcha, Kuchen und Torten, Parfums, Kleidung, Schmuck und ein Kinderprogramm. Alle Einnahmen gehen direkt an die Winterhilfe in Gaza.',
       'Brünner Straße 240, 1210 Wien', '1210 Wien',
       48.2956873, 16.4199288,
       '2026-12-20 11:00:00+01', '2026-12-20 20:00:00+01', NULL,
       'Islamic Relief Österreich', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       NULL, false)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, c FROM new_events, UNNEST(ARRAY['FUNDRAISER', 'COMMUNITY']) AS c;
