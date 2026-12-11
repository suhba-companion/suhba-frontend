-- Frühstückstreff in der Rewda Moschee, 13.12.2026. Quelle: Screenshot aus dem
-- Kanal "JAMĀʿA WIEN", am 11.12.2026 über den Foto-Upload der App
-- hereingekommen (App-Einreichung, anonym).
--
-- Datum: Das Plakat druckt "Sonntag, 13.12.26" samt Jahr; der 13.12.2026 ist
-- tatsächlich ein Sonntag.
--
-- Zeiten: "Fajr-Gebet: 6:50" ist eine echte Uhrzeit, deshalb kein
-- `start_prayer`: die Spalte würde die App nur "nach dem Fajr-Gebet" anzeigen
-- lassen und die angekündigte Uhrzeit verdecken. 6:50 ist die Gemeinschafts-
-- zeit der Moschee, der berechnete Fajr liegt laut V12__seed_prayer_times.sql
-- am 13.12.2026 um 06:01. Ein Ende kündigt das Plakat nicht an, also
-- `end_time` NULL.
--
-- Zeitzone: Am 13.12.2026 gilt die Normalzeit, also `+01`.
--
-- Veranstalter: Das Plakat selbst trägt kein Logo. Die Ankündigung kommt aus
-- dem Kanal der Jamāʿa Wien und lädt ausdrücklich "alle Brüder aus allen
-- Moscheen" ein, ist also keine reine Hausveranstaltung der Rewda Moschee.
--
-- Adresse und Koordinaten stammen vom bestehenden Eintrag "Rewda Moschee"
-- (Gödelgasse 3/5, 1100 Wien) in V7__seed_excel_spots.sql; das Plakat nennt
-- dieselbe Adresse.
--
-- Zielgruppe: Das Plakat sagt "nur für Brüder", deshalb `BROTHERS_ONLY`.
--
-- Sprache: Das Plakat nennt keine, also bleibt `event_languages` leer.
--
-- Anmeldung: Das Plakat verlangt keine und nennt keine URL.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Frühstückstreff mit Shaykh Mustafa Brahja',
       'Gemeinsames Fajr-Gebet in der Rewda Moschee, danach ein motivierender Vortrag von Shaykh Mustafa Brahja und ein gemeinsames Frühstück. Alle Brüder aus allen Moscheen sind herzlich willkommen.',
       'Gödelgasse 3/5, 1100 Wien', '1100 Wien',
       48.1667948, 16.3496651,
       '2026-12-13 06:50:00+01', NULL, NULL,
       'Jamāʿa Wien', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, 'BROTHERS_ONLY',
       NULL, false)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, c FROM new_events, UNNEST(ARRAY['PRAYER', 'LECTURE', 'COMMUNITY']) AS c;
