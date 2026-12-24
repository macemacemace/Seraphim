-- name: CreateReport :exec
INSERT INTO reports (listing_id, reporter_id, reason, details)
VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING;
-- name: ListReportedListings :many
SELECT l.id,
    l.title,
    u.name AS seller_name,
    COUNT(*) AS report_count,
    array_agg(DISTINCT r.reason)::text [] AS reasons,
    array_remove(array_agg(r.details), '')::text [] AS details
FROM reports r
    JOIN listings l ON l.id = r.listing_id
    JOIN users u ON u.id = l.seller_id
GROUP BY l.id,
    u.name
ORDER BY report_count DESC;
-- name: DeleteReports :exec
DELETE FROM reports
WHERE listing_id = @listing_id;
