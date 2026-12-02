package messages

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/macemacemace/seraphim/backend/internal/db"
)

var (
	ErrListingNotFound      = errors.New("listing not found")
	ErrOwnListing           = errors.New("this listing is yours")
	ErrConversationNotFound = errors.New("conversation not found")
	ErrNotParticipant       = errors.New("you are not part of this conversation")
	ErrInvalidMessage       = errors.New("message must be 1 to 2000 characters")
)

type messageStore interface {
	GetListing(ctx context.Context, id uuid.UUID) (db.GetListingRow, error)
	StartConversation(ctx context.Context, arg db.StartConversationParams) (db.Conversation, error)
	GetConversation(ctx context.Context, id uuid.UUID) (db.Conversation, error)
	CreateMessage(ctx context.Context, arg db.CreateMessageParams) (db.Message, error)
	TouchConversation(ctx context.Context, id uuid.UUID) error
	ListMessages(ctx context.Context, conversationID uuid.UUID) ([]db.Message, error)
	ListMyConversations(ctx context.Context, userID uuid.UUID) ([]db.ListMyConversationsRow, error)
	GetConversationDetails(ctx context.Context, id uuid.UUID) (db.GetConversationDetailsRow, error)
	MarkConversationRead(ctx context.Context, arg db.MarkConversationReadParams) error
}

type Service struct {
	store messageStore
	push  pusher
}

func NewService(store messageStore, push pusher) *Service {
	return &Service{store: store, push: push}
}

type pusher interface {
	Send(userID uuid.UUID, payload any)
}

func (s *Service) Start(ctx context.Context, listingID, buyerID uuid.UUID) (db.Conversation, error) {
	listing, err := s.store.GetListing(ctx, listingID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return db.Conversation{}, ErrListingNotFound
		}
		return db.Conversation{}, fmt.Errorf("get listing: %w", err)
	}

	if listing.SellerID == buyerID {
		return db.Conversation{}, ErrOwnListing
	}

	conversation, err := s.store.StartConversation(ctx, db.StartConversationParams{
		ListingID: listingID,
		BuyerID:   buyerID,
		SellerID:  listing.SellerID,
	})

	if err != nil {
		return db.Conversation{}, fmt.Errorf("start conversation: %w", err)
	}

	return conversation, nil
}

func (s *Service) Send(ctx context.Context, conversationID, senderID uuid.UUID, body string) (db.Message, error) {
	body = strings.TrimSpace(body)
	if body == "" || utf8.RuneCountInString(body) > 2000 {
		return db.Message{}, ErrInvalidMessage
	}

	conversation, err := s.store.GetConversation(ctx, conversationID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return db.Message{}, ErrConversationNotFound
		}

		return db.Message{}, fmt.Errorf("get conversation: %w", err)
	}

	if senderID != conversation.SellerID && senderID != conversation.BuyerID {
		return db.Message{}, ErrNotParticipant
	}

	message, err := s.store.CreateMessage(ctx, db.CreateMessageParams{
		ConversationID: conversation.ID,
		SenderID:       senderID,
		Body:           body,
	})
	if err != nil {
		return db.Message{}, fmt.Errorf("create message: %w", err)
	}

	err = s.store.TouchConversation(ctx, conversation.ID)
	if err != nil {
		return db.Message{}, fmt.Errorf("touch conversation: %w", err)
	}

	event := map[string]any{
		"type": "message",
		"message": messageResponse{
			ID:             message.ID,
			ConversationID: message.ConversationID,
			SenderID:       message.SenderID,
			Body:           message.Body,
			CreatedAt:      message.CreatedAt,
		},
	}

	s.push.Send(conversation.SellerID, event)
	s.push.Send(conversation.BuyerID, event)

	return message, nil
}

func (s *Service) History(ctx context.Context, conversationID, userID uuid.UUID) ([]db.Message, error) {
	conversation, err := s.store.GetConversation(ctx, conversationID)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrConversationNotFound
		}
		return nil, fmt.Errorf("get conversation: %w", err)
	}

	if userID != conversation.BuyerID && userID != conversation.SellerID {
		return nil, ErrNotParticipant
	}

	messages, err := s.store.ListMessages(ctx, conversation.ID)
	if err != nil {
		return nil, fmt.Errorf("list messages: %w", err)
	}
	return messages, nil
}

func (s *Service) Inbox(ctx context.Context, userID uuid.UUID) ([]db.ListMyConversationsRow, error) {
	conversations, err := s.store.ListMyConversations(ctx, userID)
	if err != nil {
		return nil, fmt.Errorf("list my conversations: %w", err)
	}

	return conversations, nil
}

func (s *Service) Details(ctx context.Context, conversationID, userID uuid.UUID) (db.GetConversationDetailsRow, error) {
	details, err := s.store.GetConversationDetails(ctx, conversationID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return db.GetConversationDetailsRow{}, ErrConversationNotFound
		}
		return db.GetConversationDetailsRow{}, fmt.Errorf("get conversation details: %w", err)
	}

	if userID != details.BuyerID && userID != details.SellerID {
		return db.GetConversationDetailsRow{}, ErrNotParticipant
	}

	return details, nil
}

func (s *Service) MarkRead(ctx context.Context, conversationID, userID uuid.UUID) error {
	conversation, err := s.store.GetConversation(ctx, conversationID)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrConversationNotFound
		}
		return fmt.Errorf("get conversation: %w", err)
	}

	if userID != conversation.BuyerID && userID != conversation.SellerID {
		return ErrNotParticipant
	}

	err = s.store.MarkConversationRead(ctx, db.MarkConversationReadParams{
		ID:     conversation.ID,
		UserID: userID,
	})

	if err != nil {
		return fmt.Errorf("mark conversation read: %w", err)
	}

	event := map[string]any{
		"type":           "read",
		"conversationId": conversation.ID,
		"readerId":       userID,
		"readAt":         time.Now(),
	}

	s.push.Send(conversation.BuyerID, event)
	s.push.Send(conversation.SellerID, event)

	return nil
}
