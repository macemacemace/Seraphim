package messages

import (
	"errors"
	"log"
	"net/http"
	"time"

	"github.com/google/uuid"

	"github.com/gin-gonic/gin"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

type startRequest struct {
	ListingID string `json:"listingId"`
}

type sendRequest struct {
	Body string `json:"body"`
}

type messageResponse struct {
	ID             uuid.UUID `json:"id"`
	ConversationID uuid.UUID `json:"conversationId"`
	SenderID       uuid.UUID `json:"senderId"`
	Body           string    `json:"body"`
	CreatedAt      time.Time `json:"createdAt"`
}

type conversationDetailsResponse struct {
	ID               uuid.UUID  `json:"id"`
	ListingID        uuid.UUID  `json:"listingId"`
	ListingTitle     string     `json:"listingTitle"`
	BuyerID          uuid.UUID  `json:"buyerId"`
	BuyerName        string     `json:"buyerName"`
	SellerID         uuid.UUID  `json:"sellerId"`
	SellerName       string     `json:"sellerName"`
	BuyerLastReadAt  *time.Time `json:"buyerLastReadAt"`
	SellerLastReadAt *time.Time `json:"sellerLastReadAt"`
}
type conversationResponse struct {
	ID            uuid.UUID `json:"id"`
	ListingID     uuid.UUID `json:"listingId"`
	ListingTitle  string    `json:"listingTitle"`
	OtherUserName string    `json:"otherUserName"`
	LastMessage   string    `json:"lastMessage"`
	LastMessageAt time.Time `json:"lastMessageAt"`
	Unread        bool      `json:"unread"`
}

func (h *Handler) Start(c *gin.Context) {
	buyerID := c.MustGet("userID").(uuid.UUID)

	var req startRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}

	listingID, err := uuid.Parse(req.ListingID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid listing id"})
		return
	}
	conversation, err := h.service.Start(c.Request.Context(), listingID, buyerID)

	if err != nil {
		if errors.Is(err, ErrListingNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}

		if errors.Is(err, ErrOwnListing) {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		log.Println("start conversation: ", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"id": conversation.ID})

}

func (h *Handler) Send(c *gin.Context) {
	senderID := c.MustGet("userID").(uuid.UUID)

	conversationID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid conversation id"})
		return
	}

	var req sendRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}

	message, err := h.service.Send(c.Request.Context(), conversationID, senderID, req.Body)
	if err != nil {
		if errors.Is(err, ErrInvalidMessage) {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrConversationNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrNotParticipant) {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}

		log.Println("send message:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.JSON(http.StatusCreated, messageResponse{
		ID:             message.ID,
		ConversationID: message.ConversationID,
		SenderID:       message.SenderID,
		Body:           message.Body,
		CreatedAt:      message.CreatedAt,
	})
}

func (h *Handler) History(c *gin.Context) {
	userID := c.MustGet("userID").(uuid.UUID)

	conversationID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid conversation id"})
		return
	}

	messages, err := h.service.History(c.Request.Context(), conversationID, userID)
	if err != nil {
		if errors.Is(err, ErrConversationNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrNotParticipant) {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}

		log.Println("message history:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	response := make([]messageResponse, 0, len(messages))
	for _, m := range messages {
		response = append(response, messageResponse{
			ID:             m.ID,
			ConversationID: m.ConversationID,
			SenderID:       m.SenderID,
			Body:           m.Body,
			CreatedAt:      m.CreatedAt,
		})
	}

	c.JSON(http.StatusOK, response)
}

func (h *Handler) Inbox(c *gin.Context) {
	userID := c.MustGet("userID").(uuid.UUID)

	conversations, err := h.service.Inbox(c.Request.Context(), userID)
	if err != nil {
		log.Println("inbox:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	response := make([]conversationResponse, 0, len(conversations))
	for _, conv := range conversations {
		response = append(response, conversationResponse{
			ID:            conv.ID,
			ListingID:     conv.ListingID,
			ListingTitle:  conv.ListingTitle,
			OtherUserName: conv.OtherUserName,
			LastMessage:   conv.LastMessage,
			LastMessageAt: conv.LastMessageAt,
			Unread:        conv.Unread,
		})
	}

	c.JSON(http.StatusOK, response)
}

func (h *Handler) Details(c *gin.Context) {
	userID := c.MustGet("userID").(uuid.UUID)

	conversationID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid conversation id"})
		return
	}

	details, err := h.service.Details(c.Request.Context(), conversationID, userID)
	if err != nil {
		if errors.Is(err, ErrConversationNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrNotParticipant) {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}

		log.Println("message details:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.JSON(http.StatusOK, conversationDetailsResponse{
		ID:               details.ID,
		ListingID:        details.ListingID,
		ListingTitle:     details.ListingTitle,
		BuyerID:          details.BuyerID,
		BuyerName:        details.BuyerName,
		SellerID:         details.SellerID,
		SellerName:       details.SellerName,
		BuyerLastReadAt:  details.BuyerLastReadAt,
		SellerLastReadAt: details.SellerLastReadAt,
	})
}

func (h *Handler) MarkRead(c *gin.Context) {
	userID := c.MustGet("userID").(uuid.UUID)

	conversationID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid conversation id"})
		return
	}

	err = h.service.MarkRead(c.Request.Context(), conversationID, userID)
	if err != nil {
		if errors.Is(err, ErrConversationNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		if errors.Is(err, ErrNotParticipant) {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}

		log.Println("mark read:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
		return
	}

	c.Status(http.StatusNoContent)
}
