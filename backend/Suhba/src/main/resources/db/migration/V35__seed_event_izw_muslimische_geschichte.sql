-- Vortrag "Muslimische Geschichte in Österreich" im Islamischen Zentrum Wien,
-- 12.12.2026. Quelle: Instagram-Post von @islamzwien.
--
-- Jahr: Das Plakat druckt "Samstag, 12. Dezember" ohne Jahr. Der 12.12.2026
-- ist ein Samstag, der Post kam am 30.11.2026 herein, also ist 2026 gemeint.
--
-- Zeiten: 15:00 Uhr ist ein echter Beginn, deshalb kein `start_prayer`. Ein
-- Ende kündigt das Plakat nicht an, also `end_time` NULL.
--
-- Zeitzone: Am 12.12.2026 gilt die Normalzeit, also `+01`.
--
-- Titel: Der Sprecher steht vorne, weil die Event-Karte lange Titel hinten
-- abschneidet. Der volle Untertitel "Wurzeln einer gewachsenen Zugehörigkeit"
-- und die drei Programmpunkte stehen in der Beschreibung.
--
-- Adresse, Koordinaten und Kontakt stammen vom bestehenden Eintrag
-- "Islamisches Zentrum Wien (IZ Wien)" (Am Bruckhaufen 3, 1210 Wien) in
-- V7__seed_excel_spots.sql bzw. V24__seed_event_sudan_benefizbasar.sql. Der
-- Veranstaltungssaal im Untergeschoss steht in der Beschreibung.
--
-- Eine Anmeldung verlangt das Plakat nicht und nennt keine URL.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Dr. Omar T. Nasr: Muslimische Geschichte in Österreich',
       'Wurzeln einer gewachsenen Zugehörigkeit: Dr. Omar T. Nasr, Historiker an der London School of Economics and Political Science, geht den Spuren der ersten Muslime in Österreich nach, erzählt von den ersten Versuchen, eine Moschee in Österreich zu errichten, und fragt nach den Errungenschaften und Herausforderungen der ersten Generationen und was wir daraus lernen können. Der Vortrag findet im Veranstaltungssaal im Untergeschoss statt.',
       'Am Bruckhaufen 3, 1210 Wien', '1210 Wien',
       48.2451678, 16.3977581,
       '2026-12-12 15:00:00+01', NULL, NULL,
       'Islamisches Zentrum Wien', 'office@islamiccentre.at, +43 1 2933194',
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       NULL, false)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, 'LECTURE' FROM new_events;
