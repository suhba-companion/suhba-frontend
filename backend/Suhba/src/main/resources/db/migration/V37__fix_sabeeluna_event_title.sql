-- Titelkorrektur zu V36: Der Vortrag heißt "Warum sagt jeder etwas anderes?"
-- und ist Teil 2 der SABEELUNA-Themenreihe. V36 hat daraus fälschlich
-- "SABEELUNA Teil 2: ..." gemacht und damit den Reihennamen zum Titel
-- erhoben. Die Reihe gehört in die Beschreibung (steht dort bereits), der
-- Titel nennt das Thema.
--
-- V36 ist bereits deployt und von Flyway angewandt, die Datei darf also
-- nicht nachträglich geändert werden (Checksum). Deshalb ein UPDATE statt
-- einer Korrektur an Ort und Stelle.
--
-- Gezielt über den alten Titel adressiert, damit die Zeile eindeutig ist und
-- nichts anderes mitgeändert wird.
UPDATE events
SET    title = 'Warum sagt jeder etwas anderes? Teil 2'
WHERE  title = 'SABEELUNA Teil 2: Warum sagt jeder etwas anderes?'
  AND  organizer = 'SABEELUNA';
