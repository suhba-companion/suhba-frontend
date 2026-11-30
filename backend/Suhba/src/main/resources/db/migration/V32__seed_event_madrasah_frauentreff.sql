-- Frauentreff der Madrasah Wien am 06.12.2026.
-- Quelle: Einladungsplakat der Madrasah Wien, per Telegram weitergeleitet
-- (Begleittext der Einladung nennt dieselben Angaben wie das Plakat).
--
-- Jahr: Das Plakat selbst druckt nur "Sonntag, 06.12.", der Begleittext der
-- Einladung nennt "Sonntag, den 06.12.2026". Der 06.12.2026 ist tatsächlich
-- ein Sonntag, beides passt also zusammen.
--
-- Zeiten: Das Plakat nennt mit 14:00-16:30 Uhr einen echten Beginn und ein
-- echtes Ende, deshalb `start_time` und `end_time` und kein `start_prayer`.
--
-- Zeitzone: Am 06.12.2026 gilt die Normalzeit (Umstellung war am 25.10.),
-- also `+01`.
--
-- Zielgruppe: Die Einladung richtet sich ausdrücklich an Schwestern
-- ("Assalamu alaikum liebe Schwester", "Frauentreffen"), deshalb
-- `audience = 'SISTERS_ONLY'` (V25).
--
-- Eine Anmeldung verlangt das Plakat nicht, es nennt auch keine URL, also
-- `requires_registration` false und kein `registration_url`.
--
-- Koordinaten: Die Fünfhausgasse kommt im Repo noch nicht vor. Adresse neu
-- über Nominatim bestimmt, der Treffer liegt exakt auf "10-12, Fünfhausgasse,
-- Rudolfsheim-Fünfhaus".
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Frauentreff: Erziehen mit Herz',
       'Frauentreff der Madrasah Wien zum Thema "Erziehen mit Herz - nach prophetischem Vorbild". Zum gemeinsamen Sonntagnachmittag gibt es ein Bring & Share Buffet: Alles Mitgebrachte versüßt uns den Nachmittag. Der Eingang ist die rechte Holztür. Nur für Frauen.',
       'Fünfhausgasse 10-12, 1150 Wien', '1150 Wien',
       48.1900918, 16.3350047,
       '2026-12-06 14:00:00+01', '2026-12-06 16:30:00+01', NULL,
       'Madrasah Wien', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, 'SISTERS_ONLY',
       NULL, false)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, 'COMMUNITY' FROM new_events;
