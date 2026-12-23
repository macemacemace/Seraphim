-- +goose Up
CREATE TABLE reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason text NOT NULL CHECK (
        reason IN ('SCAM', 'OFFENSIVE', 'PROHIBITED', 'AI', 'OTHER')
    ),
    details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 500),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (listing_id, reporter_id)
);
-- +goose Down
DROP TABLE reports;
