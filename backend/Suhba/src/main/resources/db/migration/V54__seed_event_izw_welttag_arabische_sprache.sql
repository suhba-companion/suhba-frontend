-- "Welttag der arabischen Sprache 2026" im Islamischen Zentrum Wien,
-- 19.12.2026. Quelle: Plakat des IZW, als Instagram-Repost von @islamzwien
-- am 15.12.2026 über den Foto-Upload der App hereingekommen
-- (App-Einreichung, anonym).
--
-- Datum und Zeit: Das Plakat nennt "Samstag, 19. Dezember 2026" und
-- "12:30 Uhr", also eine echte Uhrzeit und kein `start_prayer`. Der
-- 19.12.2026 ist tatsächlich ein Samstag. Ein Ende kündigt das Plakat nicht
-- an, deshalb `end_time` NULL. Am 19.12.2026 gilt die Normalzeit, also `+01`.
--
-- Ort: Das Plakat nennt als Raum den "Abu-Bakr-as-Siddiq-Saal (EG)", also das
-- Islamische Zentrum Wien selbst. Adresse, Koordinaten und Kontakt stammen vom
-- bestehenden Eintrag in V43__seed_event_izw_gesundheit_ohne_filter.sql
-- (Am Bruckhaufen 3, 1210 Wien). Der Saal steht in der Beschreibung, damit die
-- Adresse für die Route sauber bleibt.
--
-- Veranstalter: Die Kopfzeile sagt "Das Islamische Zentrum Wien lädt Sie
-- herzlich zur Feier ... ein". Die Logos der Muslimischen Weltliga stehen
-- daneben, laden aber nicht selbst ein, deshalb bleibt der Veranstalter das IZW.
--
-- Sprache: Die Fußzeile sagt "Veranstaltung auf Arabisch", also ARABIC und
-- sonst nichts.
--
-- Zielgruppe: Das Plakat schränkt nicht auf Frauen oder Männer ein, also
-- `audience` NULL. Die Bitte, keine Kinder mitzubringen, bildet die Spalte
-- nicht ab und steht deshalb in der Beschreibung.
--
-- Eintritt: Die Fußzeile sagt "Eintritt frei", also `is_free` TRUE und
-- `price_cents` NULL.
--
-- Anmeldung: Das Plakat verlangt keine und nennt keine URL.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Welttag der arabischen Sprache: Arabisch in Europa',
       'Das Islamische Zentrum Wien feiert den Welttag der arabischen Sprache 2026 unter dem Motto "Arabisch in Europa – Brücken für Dialog und Verständigung" im Abu-Bakr-as-Siddiq-Saal im Erdgeschoss. Auf dem Programm stehen Eröffnung und Begrüßung, eine Rezitation aus dem edlen Qur''an, das Grußwort des Direktors, die interaktive Präsentation "Die arabische Sprache in Buchstaben und Zahlen", eine Podiumsdiskussion mit Fachleuten und Erfolgsgeschichten aus dem Arabischunterricht, die "Wiener Erklärung zur Förderung der arabischen Sprache", die Bekanntgabe der Gründung des Internationalen Programms für die arabische Sprache (VICR), eine Pause für das Nachmittagsgebet, das Wissensquiz "Nabd ad-Dad – Der Puls der arabischen Sprache" sowie Ehrungen und ein feierlicher Abschluss. Im Anschluss Buffet und Austausch. Das Zentrum bittet darum, für einen reibungslosen Ablauf keine Kinder mitzubringen.',
       'Am Bruckhaufen 3, 1210 Wien', '1210 Wien',
       48.2451678, 16.3977581,
       '2026-12-19 12:30:00+01', NULL, NULL,
       'Islamisches Zentrum Wien', 'office@islamiccentre.at, +43 1 2933194',
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       NULL, false)
    RETURNING id
), cats AS (
    INSERT INTO event_categories (event_id, category)
    SELECT id, c FROM new_events, UNNEST(ARRAY['LECTURE', 'COMMUNITY']) AS c
)
INSERT INTO event_languages (event_id, language)
SELECT id, 'ARABIC' FROM new_events;
