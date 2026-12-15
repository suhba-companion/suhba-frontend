-- "Die Geschichte Yusufs #9" aus der Reihe Kalam Dars, 18.12.2026. Quelle:
-- Instagram-Beitrag von @muslimspace.at gemeinsam mit @omar_elattar, am
-- 15.12.2026 über den Foto-Upload der App hereingekommen (App-Einreichung,
-- anonym, dreimal dasselbe Plakat).
--
-- Datum und Zeit: Das Plakat nennt "FREITAG, 18.12" ohne Jahr und "BEGINN
-- 18:30". Der 18.12.2026 ist ein Freitag, das Jahr ist also 2026. Echte
-- Uhrzeit, deshalb kein `start_prayer`. Ein Ende nennt das Plakat nicht,
-- deshalb `end_time` NULL. Am 18.12.2026 gilt die Normalzeit, also `+01`.
--
-- Ort: Das Plakat nennt "Dua Center Moschee". Adresse und Koordinaten wie in
-- V53__fajr_club_zeit_adresse_speise.sql: Beethovenplatz 1 ist dasselbe Haus
-- wie die Kantgasse 3 aus V7__seed_excel_spots.sql, die Koordinaten bleiben
-- unverändert.
--
-- Titel: Reihe und Folgennummer stehen vorne, weil die Event-Karte lange Titel
-- hinten abschneidet und jede Folge für sich verständlich sein muss. Der
-- Sprecher Omar Elattar und die Marke Kalam Dars stehen in der Beschreibung.
--
-- Veranstalter: Das Plakat trägt nur das Logo "Kalam Dars". Eingeladen hat
-- Muslim Space (@muslimspace.at), deshalb steht das im Veranstalterfeld und
-- Kalam Dars als Reihe in der Beschreibung.
--
-- Sprache: Das Plakat ist deutsch, nennt aber keine Sprache, also bleibt
-- `event_languages` leer.
--
-- Zielgruppe: Keine Einschränkung auf dem Plakat, also `audience` NULL.
--
-- Eintritt: Das Plakat nennt weder Preis noch Ticket, also `is_free` TRUE.
--
-- Anmeldung: Das Plakat verlangt keine und nennt keine URL.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Die Geschichte Yusufs (9): Wenn man dich verleumdet II',
       'Neunter Teil der Reihe Kalam Dars zur Geschichte Yusufs mit Omar Elattar im Dua Center. Es geht weiter mit Ayah 26: Yusuf wird eines schweren Verbrechens beschuldigt und muss sich nun auch daheim wieder mit Intrigen und Anschuldigungen herumschlagen. Wie reagiert er darauf? Stift und Block mitnehmen.',
       'Beethovenplatz 1, 1010 Wien (Nähe Stadtpark U4)', '1010 Wien',
       48.2024213, 16.3773561,
       '2026-12-18 18:30:00+01', NULL, NULL,
       'Muslim Space', '@muslimspace.at',
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       NULL, false)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, c FROM new_events, UNNEST(ARRAY['CLASS', 'COMMUNITY']) AS c;
