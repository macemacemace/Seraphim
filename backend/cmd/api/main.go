package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/macemacemace/seraphim/backend/internal/auth"
	"github.com/macemacemace/seraphim/backend/internal/listings"
	"github.com/macemacemace/seraphim/backend/internal/messages"
	"github.com/macemacemace/seraphim/backend/internal/realtime"
	"github.com/macemacemace/seraphim/backend/internal/storage"

	"github.com/macemacemace/seraphim/backend/internal/db"
)

func main() {

	if err := godotenv.Load(); err != nil {
		log.Println("no .env file found, using environment variables")
	}

	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		log.Fatal("DATABASE_URL is not set")
	}

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		log.Fatal("JWT_SECRET is not set")
	}

	cloudName := os.Getenv("CLOUDINARY_CLOUD_NAME")
	cloudApiKey := os.Getenv("CLOUDINARY_API_KEY")
	cloudSecret := os.Getenv("CLOUDINARY_API_SECRET")
	if cloudName == "" || cloudApiKey == "" || cloudSecret == "" {
		log.Fatal("CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET must be set")
	}

	photos, err := storage.NewCloudinary(cloudName, cloudApiKey, cloudSecret)
	if err != nil {
		log.Fatal(err)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	pool, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		log.Fatalf("create db pool: %v", err)
	}
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		log.Fatalf("connect to db: %v", err)
	}
	log.Println("connected to database")

	router := gin.Default()

	api := router.Group("/api")

	queries := db.New(pool)

	authService := auth.NewService(queries, photos, []byte(jwtSecret))

	authHandler := auth.NewHandler(authService)

	api.POST("/auth/register", authHandler.Register)

	api.POST("/auth/login", authHandler.Login)
	api.POST("/auth/refresh", authHandler.Refresh)

	api.POST("/auth/logout", authHandler.Logout)

	api.GET("/me", auth.RequireAuth([]byte(jwtSecret)), authHandler.Me)

	listingsService := listings.NewService(queries, photos)
	hub := realtime.NewHub()
	messagesService := messages.NewService(queries, hub)
	messagesHandler := messages.NewHandler(messagesService)

	realtimeHandler := realtime.NewHandler(hub, []byte(jwtSecret), queries)
	listingsHandler := listings.NewHandler(listingsService)

	api.POST("/listings", auth.RequireAuth([]byte(jwtSecret)), listingsHandler.Create)

	api.GET("/listings/:id", listingsHandler.Get)

	api.POST("/listings/:id/photos", auth.RequireAuth([]byte(jwtSecret)), listingsHandler.AddPhoto)

	api.GET("/me/listings", auth.RequireAuth([]byte(jwtSecret)),
		listingsHandler.Mine)

	api.DELETE("/listings/:id", auth.RequireAuth([]byte(jwtSecret)), listingsHandler.Delete)

	api.PATCH("/listings/:id/status", auth.RequireAuth([]byte(jwtSecret)), listingsHandler.UpdateStatus)

	api.POST("/conversations", auth.RequireAuth([]byte(jwtSecret)), messagesHandler.Start)

	api.POST("/conversations/:id/messages", auth.RequireAuth([]byte(jwtSecret)), messagesHandler.Send)

	api.GET("/conversations/:id/messages", auth.RequireAuth([]byte(jwtSecret)), messagesHandler.History)
	api.GET("/conversations", auth.RequireAuth([]byte(jwtSecret)), messagesHandler.Inbox)
	api.GET("/conversations/:id", auth.RequireAuth([]byte(jwtSecret)), messagesHandler.Details)
	api.POST("/conversations/:id/read", auth.RequireAuth([]byte(jwtSecret)), messagesHandler.MarkRead)
	api.GET("/ws", realtimeHandler.Connect)
	api.GET("/listings", listingsHandler.ListNearby)
	api.POST("/listings/:id/save", auth.RequireAuth([]byte(jwtSecret)), listingsHandler.Save)
	api.DELETE("/listings/:id/save", auth.RequireAuth([]byte(jwtSecret)), listingsHandler.Unsave)
	api.GET("/listings/:id/saved", auth.RequireAuth([]byte(jwtSecret)), listingsHandler.IsSaved)
	api.GET("/me/saved", auth.RequireAuth([]byte(jwtSecret)), listingsHandler.Saved)

	api.GET("/health", func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
		defer cancel()

		if err := pool.Ping(ctx); err != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{"status": "unavailable", "database": "down"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"status": "ok", "database": "up"})
	})
	api.POST("/listings/:id/report", auth.RequireAuth([]byte(jwtSecret)), listingsHandler.Report)

	api.DELETE("/me", auth.RequireAuth([]byte(jwtSecret)), authHandler.DeleteAccount)

	admin := api.Group("/admin", auth.RequireAuth([]byte(jwtSecret)), auth.RequireAdmin(queries))
	admin.GET("/reports", listingsHandler.Reported)
	admin.DELETE("/listings/:id/reports", listingsHandler.DismissReports)
	admin.DELETE("/listings/:id", listingsHandler.AdminDelete)
	staticDir := os.Getenv("STATIC_DIR")
	if staticDir != "" {
		files := http.FileServer(http.Dir(staticDir))

		router.NoRoute(func(c *gin.Context) {
			if strings.HasPrefix(c.Request.URL.Path, "/api/") {
				c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
				return

			}

			path := filepath.Join(staticDir, filepath.Clean(c.Request.URL.Path))
			_, err := os.Stat(path)
			if err != nil {
				c.File(filepath.Join(staticDir, "index.html"))
				return
			}

			files.ServeHTTP(c.Writer, c.Request)
		})
	}

	api.GET("/ping", func(c *gin.Context) {
		c.String(http.StatusOK, "ok")
	})

	log.Printf("listening on :%s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("server stopped: %v", err)
	}

}
