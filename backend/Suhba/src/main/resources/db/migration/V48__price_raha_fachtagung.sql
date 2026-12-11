-- Ticketpreis der Raha Fachtagung 2027 (V46__seed_event_raha_fachtagung_2027.sql).
--
-- Quelle: die Ticketseite des Veranstalters, von der Nutzerin eingereicht. Das
-- Plakat selbst nennt nur "Jetzt Ticket sichern!", deshalb stand bisher kein
-- Betrag in der Zeile.
--
-- Preis: regulär 139,00 €, für Studierende ein begrenztes Kontingent zu 99,00 €.
-- Gespeichert wird die günstigste Stufe plus `price_from`, die App zeigt also
-- "ab 99 €". Die volle Staffelung steht in der Beschreibung, damit der Chip
-- niemandem 99 € verspricht, der keinen Studiennachweis hat.
UPDATE events
SET price_cents = 9900,
    price_from  = TRUE,
    description = description ||
        ' Das Ticket kostet regulär 139 €; für Studierende steht ein begrenztes Kontingent zu 99 € bereit, der Rabattcode ist unter info@raha-institut.at anzufordern. Im Ticket enthalten sind die Teilnahme an der gesamten Fachtagung, Mittagessen und Pausenverpflegung sowie eine Teilnahmebestätigung des Raha Instituts. Einlass ab 08:30 Uhr.'
WHERE title = 'Raha Fachtagung 2027: Muslime auf der Couch'
  AND submitted_by = 'seed';
