-- Raha Fachtagung 2027 "Alles eine Frage des Glaubens? Muslime auf der Couch",
-- 20.03.2027. Quelle: Instagram-Post von @raha_institut (gemeinsam mit
-- muslimspace.at), am 11.12.2026 über den Foto-Upload der App hereingekommen
-- (App-Einreichung, anonym).
--
-- Datum: Auf dem eingereichten Screenshot verdeckt eine Story-Blase das Datum
-- im grünen Balken, lesbar bleiben nur eine führende "2", "2027" und
-- "9 - 17 Uhr". Das Datum stammt deshalb von der Veranstalterseite
-- https://raha-institut.at/fachtagung-2027, die "Samstag, 20. März 2027"
-- nennt - passend zur sichtbaren "2" und zum Jahr. Der 20.03.2027 ist ein
-- Samstag.
--
-- Zeiten: "9 - 17 Uhr" sind echte Uhrzeiten, deshalb kein `start_prayer` und
-- ein gesetztes `end_time`. Das Programm der Veranstalterseite bestätigt
-- 09:00 Eröffnung bis 17:00 Abschluss (Registrierung ab 08:30).
--
-- Zeitzone: Die Sommerzeit beginnt 2027 am letzten Sonntag im März, dem
-- 28.03.2027. Der 20.03.2027 liegt davor, also `+01`.
--
-- Ort: Das Plakat nennt "Kardinal König Haus, Wien". Das Haus kommt im Repo
-- noch nicht vor; Adresse von der Hausseite kardinal-koenig-haus.at
-- (Kardinal-König-Platz 3, 1130 Wien), Koordinaten neu über Nominatim.
--
-- Eintritt: Das Plakat wirbt mit "Jetzt Ticket sichern!", die Tagung ist also
-- kostenpflichtig, deshalb `is_free` FALSE. Einen Preis nennt das Plakat nicht.
--
-- Anmeldung: Das Plakat nennt als Ticketquelle "raha-institut.at" ohne
-- Schema. `registration_url` zeigt deshalb auf die Tagungsseite dieser Domain,
-- auf der der Ticket-Link steht.
--
-- Sprache: Das Plakat nennt keine, also bleibt `event_languages` leer. (Die
-- Keynote von Dr. Rothman trägt laut Programm einen englischen Titel, das ist
-- aber keine Sprachangabe der Ankündigung.)
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Raha Fachtagung 2027: Muslime auf der Couch',
       'Alles eine Frage des Glaubens? Muslimische Perspektiven auf psychische Gesundheit und professionelle Hilfe. Die Fachtagung des Raha Instituts beleuchtet psychische Gesundheit aus islamischer und psychotherapeutischer Sicht: Was trägt das islamische Menschenbild zum Verständnis psychischer Gesundheit bei, wo liegen blinde Flecken in der Psychotherapie mit Musliminnen und Muslimen? Mit Keynotes von Dr. Abdallah Rothman, Leiter für Islamische Psychologie am Cambridge Muslim College und Präsident der IAIP, und Mahmoud Hemmo, MSc, Psychotherapeut und Forscher am Universitätsspital Zürich, dazu zwei Podiumsdiskussionen, Gebet in Gemeinschaft, Mittagessen und Raum zur Vernetzung. Moderation: Sümeyye Güler, MA. Organisatorisch unterstützt von Muslimspace.',
       'Kardinal-König-Platz 3, 1130 Wien', '1130 Wien',
       48.1778526, 16.2831959,
       '2027-03-20 09:00:00+01', '2027-03-20 17:00:00+01', NULL,
       'Raha Institut', NULL,
       false, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       'https://raha-institut.at/fachtagung-2027', true)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, 'LECTURE' FROM new_events;
