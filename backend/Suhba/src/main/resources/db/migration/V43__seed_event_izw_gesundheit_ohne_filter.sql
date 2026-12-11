-- Vortrag "Gesundheit ohne Filter" (Teil 2) im Islamischen Zentrum Wien,
-- 13.12.2026. Quelle: Plakat, am 08.12.2026 über den Foto-Upload der App
-- hereingekommen (App-Einreichung, anonym, also unbestätigte Absenderin).
--
-- Titel: Das eingereichte Foto ist ein Screenshot, dessen Lautstärke-Overlay
-- den Titelanfang zweier Zeilen verdeckt ("...lartext in Zeiten / ...n Social
-- Media"). Aus den sichtbaren Resten ergibt sich "Klartext in Zeiten von
-- Social Media"; der volle Untertitel steht deshalb nur in der Beschreibung,
-- im Titel steht die Referentin vorne, weil die Event-Karte lange Titel
-- hinten abschneidet.
--
-- Datum: Das Plakat druckt "13.12.2026" samt Jahr. Das ist ein Sonntag.
--
-- Zeiten: "12:00 UHR" ist ein echter Beginn, deshalb kein `start_prayer`. Ein
-- Ende kündigt das Plakat nicht an, also `end_time` NULL.
--
-- Zeitzone: Am 13.12.2026 gilt die Normalzeit, also `+01`.
--
-- Ort: Das Plakat nennt nur "Am Bruckhaufen 3". Adresse, Koordinaten und
-- Kontakt stammen vom bestehenden Eintrag "Islamisches Zentrum Wien" in
-- V35__seed_event_izw_muslimische_geschichte.sql bzw. V39__seed_event_izw_her_day.sql.
--
-- Zielgruppe: Die Fußzeile sagt "Für Frauen", deshalb `SISTERS_ONLY`.
--
-- Eintritt: "Eintritt frei", also `is_free` TRUE.
--
-- Sprache: Das Plakat nennt keine, also bleibt `event_languages` leer.
--
-- Anmeldung: Der QR-Code auf dem Plakat ist ausdrücklich zum Einreichen von
-- Fragen ("Stelle hier deine Fragen!"), keine Anmeldung. Eine Anmelde-URL
-- steht nicht auf dem Plakat, deshalb `registration_url` NULL und
-- `requires_registration` FALSE.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Sophie Manninger: Gesundheit ohne Filter (Teil 2)',
       'Klartext in Zeiten von Social Media: Wie du Verantwortung für deine Gesundheit übernimmst. Sophie Manninger, Diätologin und Expertin für Frauengesundheit, zeigt im zweiten Teil ihrer Reihe einfache Schritte für Einkauf und Alltag. Themen des Vortrags: hormonfreundlicher Lebensstil, Kinderwunsch, Schwangerschaft und Stillzeit, Nährstoffmängel unserer Zeit und Laborwerte, individuelle Supplemente, Umweltgifte in Lebensmitteln und Haushalt, Zusatzstoffe und Zutatenlisten verstehen sowie der Teufelskreis von Diäten. Fragen können vorab über den QR-Code auf dem Plakat eingereicht werden. Für Kaffee und Kuchen ist gesorgt. Organisiert vom Frauenreferat am IZW.',
       'Am Bruckhaufen 3, 1210 Wien', '1210 Wien',
       48.2451678, 16.3977581,
       '2026-12-13 12:00:00+01', NULL, NULL,
       'Islamisches Zentrum Wien', 'office@islamiccentre.at, +43 1 2933194',
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, 'SISTERS_ONLY',
       NULL, false)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, 'LECTURE' FROM new_events;
