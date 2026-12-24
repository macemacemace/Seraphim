package auth

import (
	"context"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/macemacemace/seraphim/backend/internal/db"
)

type roleStore interface {
	GetUserByID(ctx context.Context, id uuid.UUID) (db.User, error)
}

func RequireAdmin(store roleStore) gin.HandlerFunc {
	return func(c *gin.Context) {
		userID := c.MustGet("userID").(uuid.UUID)

		user, err := store.GetUserByID(c.Request.Context(), userID)

		if err != nil {
			log.Println("check admin:", err)
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}

		if user.Role != "ADMIN" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}

		c.Next()
	}
}
