package main

import (
	"log"
	"net/http"

	"encrypted-card-vault/internal/config"
	"encrypted-card-vault/internal/db"
	"encrypted-card-vault/internal/handlers"
	"encrypted-card-vault/internal/middleware"
	"encrypted-card-vault/internal/repositories"
	"encrypted-card-vault/internal/services"
	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.Load()

	conn, err := db.Connect(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database connection failed: %v", err)
	}
	defer conn.Close()

	if err := db.RunMigrations(conn, "migrations"); err != nil {
		log.Fatalf("database migration failed: %v", err)
	}

	userRepo := repositories.NewPostgresUserRepository(conn)
	cardRepo := repositories.NewPostgresCardRepository(conn)

	authSvc := services.NewAuthService(userRepo, cfg.JWTSecret)
	cardSvc := services.NewCardService(cardRepo)

	authHandler := handlers.NewAuthHandler(authSvc)
	cardHandler := handlers.NewCardHandler(cardSvc)

	router := gin.New()
	router.Use(gin.Recovery())
	router.Use(middleware.RequestLogger())
	router.Use(middleware.CORS(cfg.CORSOrigin))

	// Future work: add per-IP / per-account rate limiting on auth endpoints.
	api := router.Group("/api")
	{
		api.GET("/health", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"status": "ok"})
		})

		auth := api.Group("/auth")
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
			auth.PUT("/vault-verifier", middleware.JWTAuth(authSvc), authHandler.SetVaultVerifier)
		}

		cards := api.Group("/cards", middleware.JWTAuth(authSvc))
		{
			cards.GET("", cardHandler.List)
			cards.POST("", cardHandler.Create)
			cards.PUT("/:id", cardHandler.Update)
			cards.DELETE("/:id", cardHandler.Delete)
		}
	}

	log.Printf("API listening on :%s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("server stopped: %v", err)
	}
}
