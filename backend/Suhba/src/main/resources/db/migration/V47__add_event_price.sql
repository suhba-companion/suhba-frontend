-- Preis eines Events. Bisher trug `is_free` nur die Information "kostenlos ja/nein":
-- eine Fachtagung mit Ticket sah damit genauso aus wie ein Vortrag, dessen Preis
-- niemand kennt - in beiden Fällen fehlte einfach der "Kostenlos"-Chip.
--
-- `price_cents` statt einer Kommazahl, damit kein Rundungsfehler in einen Preis
-- gerät. Währung ist immer Euro: die App zeigt ausschließlich Wien.
--
-- `price_from` sagt, dass der Betrag die günstigste Stufe ist ("ab 99 €"). Plakate
-- staffeln Preise regelmäßig (regulär/ermäßigt/Studierende). Gespeichert wird die
-- niedrigste Stufe, der volle Wortlaut gehört in die Beschreibung: so verspricht
-- der Chip nie einen Preis, den es nicht gibt.
ALTER TABLE events ADD COLUMN price_cents INTEGER;
ALTER TABLE events ADD COLUMN price_from BOOLEAN NOT NULL DEFAULT FALSE;

-- Kein negativer Preis.
ALTER TABLE events ADD CONSTRAINT events_price_cents_non_negative
    CHECK (price_cents IS NULL OR price_cents >= 0);

-- Kostenlos und ein Betrag widersprechen sich. Wer kostenlos sagt, trägt keinen Preis.
ALTER TABLE events ADD CONSTRAINT events_price_excludes_free
    CHECK (NOT (is_free AND price_cents IS NOT NULL));

-- "ab" braucht einen Betrag, an dem es hängt.
ALTER TABLE events ADD CONSTRAINT events_price_from_needs_price
    CHECK (price_from = FALSE OR price_cents IS NOT NULL);
