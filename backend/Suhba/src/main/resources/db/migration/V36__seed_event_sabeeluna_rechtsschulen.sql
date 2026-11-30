-- SABEELUNA-Themenreihe, Teil 2: "Warum sagt jeder etwas anderes?" am
-- 06.12.2026 im Islamischen Zentrum Wien.
-- Quelle: Ankündigungsplakat des SABEELUNA-Teams samt Begleittext, per
-- Telegram weitergeleitet.
--
-- Jahr: Der Begleittext nennt "Sonntag, 06.12.2026", das Plakat nur
-- "Sonntag 06.12.". Der 06.12.2026 ist ein Sonntag, beides passt zusammen.
--
-- Zeiten: Plakat und Text nennen mit 14:00 Uhr eine echte Uhrzeit, deshalb
-- `start_time` und bewusst KEIN `start_prayer`: formatEventTime() im Frontend
-- zeigt bei gesetztem `start_prayer` ausschließlich "nach dem Asr-Gebet" und
-- unterschlägt die Uhrzeit. Hier ist die Uhrzeit aber angekündigt und soll
-- sichtbar bleiben. Der Zusatz "nach dem Asr-Gebet" steht deshalb in der
-- Beschreibung. Laut V12 ist Asr am 06.12.2026 um 13:47, 14:00 liegt also
-- tatsächlich danach. Gleiche Logik wie V29__seed_event_soulfood_cafe.sql.
--
-- Ein Ende kündigt das Plakat nicht an, also `end_time` NULL.
--
-- Zeitzone: Am 06.12.2026 gilt die Normalzeit, also `+01`.
--
-- Saal: Das Plakat druckt "EG-Saal", der Begleittext "Abu-Bakr-Saal". Beides
-- bezeichnet denselben Ort im Erdgeschoss, deshalb stehen beide Angaben in
-- der Beschreibung, statt eine davon stillschweigend zu verwerfen.
--
-- Adresse und Koordinaten stammen vom bestehenden Eintrag "Islamisches
-- Zentrum Wien (IZ Wien)" (Am Bruckhaufen 3, 1210 Wien) in
-- V7__seed_excel_spots.sql.
--
-- Anmeldung: Der Begleittext nennt mit https://forms.gle/2NRQofqbnQ9KS8by8
-- eine echte URL (im Original in eckigen Klammern, die nicht Teil des Links
-- sind), die also in `registration_url` darf.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('SABEELUNA Teil 2: Warum sagt jeder etwas anderes?',
       'Zweiter Teil der SABEELUNA-Themenreihe nach dem Auftakt "Wem kann ich glauben?". Mit Dr. Mu''min Wolfgang Bauer, MA, Islamischer Theologe und Islamwissenschaftler, geht es um die Fragen: Warum gibt es unterschiedliche Gelehrtenmeinungen? Was sind die islamischen Rechtsschulen? Muss ich einer bestimmten Rechtsschule folgen? Und wie gehe ich mit unterschiedlichen Auffassungen um? Beginn ist um 14:00 Uhr nach dem Asr-Gebet im Abu-Bakr-Saal im Erdgeschoss. Auch wer beim ersten Teil nicht dabei war, ist herzlich willkommen.',
       'Am Bruckhaufen 3, 1210 Wien', '1210 Wien',
       48.2451678, 16.3977581,
       '2026-12-06 14:00:00+01', NULL, NULL,
       'SABEELUNA', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       'https://forms.gle/2NRQofqbnQ9KS8by8', true)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, 'LECTURE' FROM new_events;
