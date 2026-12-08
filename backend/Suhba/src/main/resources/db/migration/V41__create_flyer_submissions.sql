-- Flyers people upload in the app. This table is a queue, not storage: the poster waits
-- here only until scripts/fetch-flyers.sh pulls it into the local flyers/ folder and
-- deletes the row. Nothing is served from it, so no image ever reaches a reader before a
-- human has read the flyer and written the seed migration.
CREATE TABLE flyer_submissions (
    id BIGSERIAL PRIMARY KEY,
    image BYTEA NOT NULL,
    content_type VARCHAR(40) NOT NULL,
    caption VARCHAR(500),
    submitted_by VARCHAR(100),
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_flyer_submissions_created_at ON flyer_submissions (created_at);
