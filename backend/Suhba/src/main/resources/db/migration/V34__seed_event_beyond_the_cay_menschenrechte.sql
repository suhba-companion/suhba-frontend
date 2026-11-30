-- "Beyond the Çay" der MÖH Wien gemeinsam mit der Dokustelle Österreich,
-- 05.12.2026. Quelle: Ankündigung der MÖH Wien, per Telegram weitergeleitet;
-- das Plakat trägt die Logos von Dokustelle und MÖH Wien.
--
-- Jahr: Die Ankündigung nennt nur "5. Dezember". Sie kam am 30.11.2026 herein
-- und der Termin liegt danach, also ist 2026 gemeint.
--
-- Zeiten: "ab 13.30 Uhr" ist ein echter Beginn, deshalb kein `start_prayer`.
-- Ein Ende wird nicht angekündigt, also `end_time` NULL.
--
-- Zeitzone: Am 05.12.2026 gilt die Normalzeit, also `+01`.
--
-- Ort: "NIG, SR D im 4. Stock" ist das Neue Institutsgebäude der Universität
-- Wien, Universitätsstraße 7, 1010 Wien. Der Seminarraum steht in der
-- Beschreibung, weil `address` nur die Anfahrt tragen soll.
--
-- Anmeldung: Die Ankündigung nennt mit https://luma.com/wbcfc00b eine echte
-- URL, die also in `registration_url` darf.
--
-- Koordinaten: Die Universitätsstraße 7 kommt im Repo noch nicht vor, neu
-- über Nominatim bestimmt.
WITH new_events AS (
    INSERT INTO events (title, description, address, district, latitude, longitude,
                        start_time, end_time, start_prayer, organizer, contact_info,
                        is_free, google_maps_url, status, submitted_by, upvotes,
                        recurrence, recurrence_until, audience,
                        registration_url, requires_registration)
    VALUES
      ('Beyond the Çay: Menschenrechte im Alltag',
       'Beyond the Çay, dieses Mal über Menschenrechte im Alltag: von der Theorie zur Praxis. Zu Gast ist Ümmü Selime Türe, Kultur- und Sozialanthropologin sowie Psychosozialarbeiterin der Dokustelle Österreich, der Dokumentations- und Beratungsstelle für Islamfeindlichkeit und antimuslimischen Rassismus. Die Leitfrage: Wie werden Menschenrechte im Alltag spürbar und lebbar? Der Vortrag findet im Neuen Institutsgebäude (NIG) im Seminarraum D im 4. Stock statt.',
       'Universitätsstraße 7, 1010 Wien', '1010 Wien',
       48.2141686, 16.3578091,
       '2026-12-05 13:30:00+01', NULL, NULL,
       'MÖH Wien', NULL,
       true, NULL,
       'APPROVED', 'seed', 0,
       NULL, NULL, NULL,
       'https://luma.com/wbcfc00b', true)
    RETURNING id
)
INSERT INTO event_categories (event_id, category)
SELECT id, c FROM new_events, UNNEST(ARRAY['LECTURE', 'COMMUNITY']) AS c;
