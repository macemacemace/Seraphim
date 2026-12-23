-- name: CreateReport :exec
INSERT INTO reports (listing_id, reporter_id, reason, details)
VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING;
