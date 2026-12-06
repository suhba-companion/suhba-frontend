-- The language an event is held in. Several are possible on purpose: a lecture in
-- Arabic with German translation carries both. Mirrors the `event_categories`
-- precedent from V19.
CREATE TABLE event_languages (
    event_id BIGINT      NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    language VARCHAR(20) NOT NULL,
    PRIMARY KEY (event_id, language)
);

-- Existing events stay without a language rather than guessing one: an empty set
-- means "not stated", and the clients show no badge for it.
