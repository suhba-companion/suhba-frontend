-- "Trivia Night" der MÖH Wien, 17.12.2026. Quelle: Screenshot aus dem
-- Announcements-Kanal der MÖH Wien Community, am 09.12.2026 über den
-- Foto-Upload der App hereingekommen (App-Einreichung, anonym).
--
-- Datum: Plakat und Ankündigungstext nennen beide den 17. Dezember, ohne
-- Jahr. Der 17.12.2026 ist ein Donnerstag, die Einreichung kam am 09.12.2026
-- herein, also ist 2026 gemeint.
--
-- Zeiten: "6 PM" auf dem Plakat und "6:00 PM" im Ankündigungstext sind ein
-- echter Beginn, deshalb kein `start_prayer`. Ein Ende kündigt weder Plakat
-- noch Text an, also `end_time` NULL. (Die verlinkte Luma-Seite trägt
-- 17:30-20:00 ein; maßgeblich ist hier die Ankündigung, die zweimal 18:00
-- nennt.)
--
-- Zeitzone: Am 17.12.2026 gilt die Normalzeit, also `+01`.
--
-- Ort: Die Ankündigung nennt nur "Währinger Straße, SR 7", ohne Hausnummer,
-- und die Luma-Seite hinterlegt ebenfalls nur die Straße ("SR 7 -
-- Seminarraum 7"). Seminarraum 7 an der Währinger Straße ist der Raum im
-- Universitätsgebäude Währinger Straße 29, 1090 Wien (Raumverzeichnis der
-- Universität Wien, event.univie.ac.at/w29); der einzige andere Uni-Wien-Raum
-- dieses Namens liegt im Hauptgebäude am Universitätsring. Die MÖH Wien hat
-- zuletzt im NIG getagt (V34__seed_event_beyond_the_cay_menschenrechte.sql).
-- Koordinaten neu über Nominatim bestimmt, der Seminarraum steht in der
-- Beschreibung, weil `address` nur die Anfahrt tragen soll.
--
-- Anmeldung: Die Ankündigung nennt mit https://luma.com/ghs7e0m6 eine echte
-- URL, die also in `registration_url` darf.
--
-- Sprache: Plakat und Text sind auf Englisch, eine Sprachangabe macht die
-- Ankündigung aber nicht, also bleibt `event_languages` leer.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Trivia Night',
       'Die Trivia Night der MÖH Wien kommt auf vielfachen Wunsch zurück: Allgemeinwissen in vier Kategorien, gespielt wird in Teams, niemand sitzt allein vor den Fragen. Der Abend findet im Seminarraum 7 statt. Anmeldung über Luma.',
       'Währinger Straße 29, 1090 Wien', '1090 Wien',
       48.2199921, 16.3561962,
       '2026-12-17 18:00:00+01', NULL, NULL,
       'MÖH Wien', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       'https://luma.com/ghs7e0m6', true)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, 'COMMUNITY' FROM new_events;
