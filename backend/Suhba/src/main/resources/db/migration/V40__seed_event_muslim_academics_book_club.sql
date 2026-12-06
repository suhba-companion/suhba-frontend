-- Erste Session des "Muslim Academics Book Club" mit Dr. Omar T. Nasr,
-- 14.12.2026. Quelle: Ankündigungsplakat von @muslim_academics, am 06.12.2026
-- über den Flyer-Posteingang hereingekommen.
--
-- Jahr: Das Plakat druckt "1. Session: 14.12.2026" samt Jahr. Der 14.12.2026 ist
-- ein Montag, das passt zur Ankündigung "Jeden 2. Montag".
--
-- Nur dieser eine Termin: Das Plakat kündigt zwar eine Reihe "Jeden 2. Montag"
-- an, lässt aber offen, ob alle zwei Wochen oder der zweite Montag im Monat
-- gemeint ist. Beide Lesarten passen auf den 14.12. Statt zu raten steht hier
-- nur die erste Session, `recurrence` bleibt NULL. Die Serie kommt nach, sobald
-- der Rhythmus feststeht.
--
-- Ort: Das Plakat nennt die Folgetermine "online", die erste Session aber
-- ausdrücklich "Präsenz in Wien, Dua Center, Beethovenplatz 1, 1010 Wien". Eine
-- Event-Zeile hält nur eine Adresse, und eingetragen ist hier die
-- Präsenz-Session. Die Adresse steht so auf dem Plakat.
--
-- Adresse und Koordinaten stammen vom bestehenden Eintrag "Dua Center Moschee"
-- in V7__seed_excel_spots.sql, den auch V30__seed_event_fajr_club.sql nutzt.
-- Das Plakat schreibt "Beethovenplatz 1", der Bestand "Kantgasse 3": laut
-- Nutzerin dasselbe Haus an derselben Ecke im 1. Bezirk. Eingetragen ist die
-- Schreibweise aus dem Bestand, damit das Venue über alle Events hinweg
-- denselben Adresstext trägt.
--
-- Zeiten: "18:30–20:30" sind echte Uhrzeiten, deshalb kein `start_prayer`, und
-- das angekündigte Ende steht in `end_time`.
--
-- Zeitzone: Am 14.12.2026 gilt die Normalzeit, also `+01`.
--
-- Sprache: Das Plakat nennt keine, also bleibt `event_languages` leer.
--
-- Anmeldung: Das Plakat verlangt eine ("ANMELDUNG"), nennt aber nur einen
-- QR-Code und keine lesbare URL. Deshalb `requires_registration` TRUE und
-- `registration_url` NULL.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Dr. Omar T. Nasr: Muslim Academics Book Club',
       'Let''s Read & Reflect: Der Muslim Academics Book Club schafft einen Raum, in dem gemeinsam gelesen, Wissen vertieft, neue Perspektiven entdeckt und miteinander reflektiert wird. Auf der Buchauswahl stehen seelische Werke, Klassiker der islamischen Tradition und Islamwissenschaft sowie intellektuelle, geschichtliche, kulturelle und literarische Bücher. Diese erste Session findet in Präsenz im Dua Center statt, die weiteren Termine laut Ankündigung jeden zweiten Montag online. Angemeldet wird über den QR-Code auf dem Plakat.',
       'Kantgasse 3, 1010 Wien', '1010 Wien',
       48.2024213, 16.3773561,
       '2026-12-14 18:30:00+01', '2026-12-14 20:30:00+01', NULL,
       'Muslim Academics', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       NULL, true)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, 'CLASS' FROM new_events;
