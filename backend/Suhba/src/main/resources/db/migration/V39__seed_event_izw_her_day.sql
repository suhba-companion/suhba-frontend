-- Frauenfest "HER DAY" im Islamischen Zentrum Wien, 08.12.2026.
-- Quelle: Ankündigungsplakat des IZW, am 06.12.2026 über den Flyer-Posteingang
-- hereingekommen.
--
-- Jahr: Das Plakat druckt "Dienstag, 8. Dez 2026" samt Jahr. Der 08.12.2026 ist
-- ein Dienstag, das passt zusammen.
--
-- Zeiten: "10:30 Uhr bis 18:30 Uhr" sind echte Uhrzeiten, deshalb kein
-- `start_prayer`, und das angekündigte Ende steht in `end_time`.
--
-- Zeitzone: Am 08.12.2026 gilt die Normalzeit, also `+01`.
--
-- Adresse, Koordinaten und Kontakt stammen vom bestehenden Eintrag
-- "Islamisches Zentrum Wien" (Am Bruckhaufen 3, 1210 Wien) in
-- V35__seed_event_izw_muslimische_geschichte.sql. Das Plakat nennt dieselbe
-- Adresse.
--
-- Zielgruppe: Das Plakat sagt selbst "Ein besonderer Tag von Frauen für Frauen"
-- und "A Day by Women, for Women", deshalb `SISTERS_ONLY`.
--
-- Sprache: Das Plakat nennt keine, also bleibt `event_languages` leer.
--
-- Eintritt: Das Plakat nennt keinen Preis. `is_free` bleibt auf dem Default TRUE,
-- wie bei den übrigen IZW-Seeds.
--
-- Eine Anmeldung verlangt das Plakat nicht. Die Fußzeile nennt nur die
-- allgemeine Seite www.izwien.at, keine Anmelde-URL, deshalb
-- `registration_url` NULL.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('HER DAY: Ein Tag von Frauen für Frauen',
       'Das Islamische Zentrum Wien lädt zu einem besonderen Frauenfest: ein Tag voller Inspiration, Begegnungen, vielfältiger Angebote und bereicherndem Austausch, der zum Entdecken, Genießen, Informieren und Netzwerken einlädt. Vor Ort erwarten euch Mode und Hijabs, Beauty und Hautpflege, Frauenprodukte und Kleinunternehmen, Schmuck und Accessoires, Sport und Fitness, Familien- und psychologische Beratung, Hijama und Massage sowie Ernährung und Gesundheit. Organisiert vom Frauenreferat des IZW.',
       'Am Bruckhaufen 3, 1210 Wien', '1210 Wien',
       48.2451678, 16.3977581,
       '2026-12-08 10:30:00+01', '2026-12-08 18:30:00+01', NULL,
       'Islamisches Zentrum Wien', 'office@islamiccentre.at, +43 1 2933194',
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, 'SISTERS_ONLY',
       NULL, false)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, 'COMMUNITY' FROM new_events;
