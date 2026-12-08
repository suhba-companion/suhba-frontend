-- Der Fajr Club läuft nicht vom Mizan Collective allein, sondern gemeinsam mit
-- Muslim Space. V30 hat die Kooperation nur in der Beschreibung erwähnt und als
-- Veranstalter das Mizan Collective eingetragen; in der App steht unter ORGANISATOR
-- aber genau dieses Feld, also gehören beide hinein.
--
-- V30 selbst bleibt unangetastet: die Migration ist angewendet, ihr Flyway-Checksum
-- darf sich nicht ändern.
UPDATE events
   SET organizer  = 'Mizan Collective und Muslim Space',
       updated_at = now()
 WHERE title      = 'Fajr Club'
   AND organizer  = 'Mizan Collective';
