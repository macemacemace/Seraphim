package realtime

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"github.com/macemacemace/seraphim/backend/internal/auth"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

type Handler struct {
	hub    *Hub
	secret []byte
}

func NewHandler(hub *Hub, secret []byte) *Handler {
	return &Handler{hub: hub, secret: secret}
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
		_, _, err := conn.ReadMessage()
		if err != nil {
			return
		}
	}
}
