-- Der Fajr Club startet nicht mehr um 06:10, sondern um 06:40, es gibt warme
-- Speise dazu, und die Adresse soll in der App so stehen, wie sie die Leute vor
-- Ort suchen: Beethovenplatz 1 mit dem Hinweis auf den Stadtpark (U4).
--
-- Zur Adresse: Beethovenplatz 1 und Kantgasse 3 sind dasselbe Haus an derselben
-- Ecke. V30 hatte Kantgasse 3 aus V7__seed_excel_spots.sql übernommen; die
-- Nutzerin gibt jetzt Beethovenplatz 1 vor, weil der Flyer und die Leute den
-- Eingang so nennen. Die Koordinaten bleiben unverändert, es ist derselbe Ort.
--
-- Zur Uhrzeit: `start_time` ist bei `recurrence = 'WEEKLY'` zugleich Anker und
-- erster Termin, die Folgetermine projiziert EventServiceImpl beim Lesen. Es
-- zählt also die Tageszeit, das Ankerdatum 01.11.2026 liegt in der
-- Vergangenheit. 06:40 liegt im Winter klar vor Sonnenaufgang (20.12.2026:
-- Fajr 06:06, Shuruq 07:42 laut V12).
UPDATE events
   SET start_time  = '2026-11-01 06:40:00+01',
       address     = 'Beethovenplatz 1, 1010 Wien (Nähe Stadtpark U4)',
       description = 'Das Mizan Collective lädt in Kooperation mit Muslim Space jeden Sonntag um 06:40 Uhr zum gemeinsamen Fajr-Gebet ins Dua Center. Im Anschluss gibt es eine warme Speise. Für alle, Eintritt frei.',
       updated_at  = now()
 WHERE title       = 'Fajr Club';
