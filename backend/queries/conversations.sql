-- name: StartConversation :one
INSERT INTO conversations (listing_id, buyer_id, seller_id)
VALUES (@listing_id, @buyer_id, @seller_id) ON CONFLICT (listing_id, buyer_id) DO
UPDATE
SET listing_id = EXCLUDED.listing_id
RETURNING *;
-- name: GetConversation :one
SELECT *
FROM conversations
WHERE id = @id;
-- name: CreateMessage :one
INSERT INTO messages (conversation_id, sender_id, body)
VALUES (@conversation_id, @sender_id, @body)
RETURNING *;
-- name: TouchConversation :exec
UPDATE conversations
SET last_message_at = now()
WHERE id = @id;
-- name: ListMessages :many
SELECT *
FROM messages
WHERE conversation_id = @conversation_id
ORDER BY created_at ASC;
-- name: ListMyConversations :many
SELECT conversations.id,
    conversations.listing_id,
    conversations.buyer_id,
    conversations.seller_id,
    conversations.last_message_at,
    listings.title AS listing_title,
    other_user.name AS other_user_name,
    COALESCE(
        (
            SELECT body
            FROM messages
            WHERE messages.conversation_id = conversations.id
            ORDER BY messages.created_at DESC
            LIMIT 1
        ), ''
    )::text AS last_message
FROM conversations
    JOIN listings ON listings.id = conversations.listing_id
    JOIN users AS other_user ON other_user.id = CASE
        WHEN conversations.buyer_id = @user_id THEN conversations.seller_id
        ELSE conversations.buyer_id
    END
WHERE (
        conversations.buyer_id = @user_id
        OR conversations.seller_id = @user_id
    )
    AND EXISTS (
        SELECT 1
        FROM messages
        WHERE messages.conversation_id = conversations.id
    )
ORDER BY conversations.last_message_at DESC;
-- name: GetConversationDetails :one
SELECT conversations.id,
    conversations.listing_id,
    conversations.buyer_id,
    conversations.seller_id,
    listings.title AS listing_title,
    buyers.name AS buyer_name,
    sellers.name AS seller_name
FROM conversations
    JOIN listings ON listings.id = conversations.listing_id
    JOIN users AS buyers ON buyers.id = conversations.buyer_id
    JOIN users AS sellers ON sellers.id = conversations.seller_id
WHERE conversations.id = @id;
