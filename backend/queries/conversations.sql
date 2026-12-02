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
    )::text AS last_message,
    EXISTS (
        SELECT 1
        FROM messages
        WHERE messages.conversation_id = conversations.id
            AND messages.sender_id <> @user_id
            AND messages.created_at > COALESCE (
                CASE
                    WHEN conversations.buyer_id = @user_id THEN conversations.buyer_last_read_at
                    ELSE conversations.seller_last_read_at
                END,
                '-infinity'
            )
    ) AS unread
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
    sellers.name AS seller_name,
    conversations.buyer_last_read_at,
    conversations.seller_last_read_at
FROM conversations
    JOIN listings ON listings.id = conversations.listing_id
    JOIN users AS buyers ON buyers.id = conversations.buyer_id
    JOIN users AS sellers ON sellers.id = conversations.seller_id
WHERE conversations.id = @id;
-- name: MarkConversationRead :exec
UPDATE conversations
SET buyer_last_read_at = CASE
        WHEN buyer_id = @user_id THEN now()
        ELSE buyer_last_read_at
    END,
    seller_last_read_at = CASE
        WHEN seller_id = @user_id THEN now()
        ELSE conversations.seller_last_read_at
    END
WHERE id = @id;
