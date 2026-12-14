-- name: SaveListing :exec
INSERT INTO saved_listings (user_id, listing_id)
VALUES ($1, $2) ON CONFLICT DO NOTHING;
-- name: UnsaveListing :exec
DELETE FROM saved_listings
WHERE user_id = $1
    AND listing_id = $2;
-- name: IsListingSaved :one
SELECT EXISTS (
        SELECT 1
        FROM saved_listings
        WHERE user_id = $1
            AND listing_id = $2
    );
-- name: ListSavedListings :many
SELECT listings.id,
    listings.seller_id,
    listings.type,
    listings.title,
    listings.price,
    listings.status,
    listings.created_at,
    COALESCE(
        (
            SELECT url
            FROM listing_photos
            WHERE listing_photos.listing_id = listings.id
            ORDER BY position
            LIMIT 1
        ), ''
    )::text AS cover_url
FROM saved_listings
    JOIN listings ON listings.id = saved_listings.listing_id
WHERE saved_listings.user_id = $1
ORDER BY saved_listings.created_at DESC;
