package realtime

import (
	"context"
	"net/http"
	"os"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/gorilla/websocket"
	"github.com/macemacemace/seraphim/backend/internal/auth"
	"github.com/macemacemace/seraphim/backend/internal/db"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		allowed := os.Getenv("ALLOWED_ORIGIN")
		if allowed == "" {
			return true
		}
		origin := r.Header.Get("Origin")
		for _, o := range strings.Split(allowed, "/") {
			if strings.TrimSpace(o) == origin {
				return true
			}
		}
		return false
	},
}

type conversationStore interface {
	GetConversation(ctx context.Context, id uuid.UUID) (db.Conversation, error)
}
type Handler struct {
	hub    *Hub
	secret []byte
	store  conversationStore
}

func NewHandler(hub *Hub, secret []byte, store conversationStore) *Handler {
	return &Handler{hub: hub, secret: secret, store: store}
}

func (h *Handler) Connect(c *gin.Context) {
	userID, err := auth.ParseAccessToken(c.Query("token"), h.secret)

	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}

	h.hub.Add(userID, conn)
	defer h.hub.Remove(userID, conn)

	defer conn.Close()

	for {
		var incoming struct {
			Type           string    `json:"type"`
			ConversationID uuid.UUID `json:"conversationId"`
		}

		err := conn.ReadJSON(&incoming)
		if err != nil {
			return
		}
		if incoming.Type != "typing" {
			continue
		}

		conversation, err := h.store.GetConversation(c.Request.Context(), incoming.ConversationID)
		if err != nil {
			continue
		}

		var otherID uuid.UUID
		if userID == conversation.BuyerID {
			otherID = conversation.SellerID
		} else if userID == conversation.SellerID {
			otherID = conversation.BuyerID
		} else {
			continue
		}

		h.hub.Send(otherID, map[string]any{
			"type":           "typing",
			"conversationId": conversation.ID,
			"userId":         userID,
		})
	}
}
