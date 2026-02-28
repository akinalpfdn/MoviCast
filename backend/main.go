// Package main is the entry point for the moviCast backend API.
// It wires dependencies, configures routes, and handles graceful shutdown.
package main

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"github.com/akinalpfdn/moviCast/backend/config"
	"github.com/akinalpfdn/moviCast/backend/handler"
	"github.com/akinalpfdn/moviCast/backend/middleware"
	"github.com/akinalpfdn/moviCast/backend/service"
)

func main() {
	// Load .env file if present (development convenience)
	godotenv.Load()

	// Load configuration once at startup
	cfg, err := config.Load()
	if err != nil {
		slog.Error("failed to load configuration", "error", err)
		os.Exit(1)
	}

	// Create services (dependency injection)
	authSvc := service.NewAuthService(cfg.Username, cfg.PasswordHash, cfg.JWTSecret)
	sessionSvc := service.NewSessionService()
	liveKitSvc := service.NewLiveKitService(cfg.LiveKitAPIKey, cfg.LiveKitAPISecret)

	// Create handlers
	healthHandler := handler.NewHealthHandler()
	authHandler := handler.NewAuthHandler(authSvc)
	sessionHandler := handler.NewSessionHandler(sessionSvc, liveKitSvc)

	// Configure router
	gin.SetMode(gin.ReleaseMode)
	router := gin.New()

	// Middleware chain: logging → CORS → routes
	router.Use(middleware.Logger())
	router.Use(middleware.CORS(cfg.CORSOrigin))
	router.Use(gin.Recovery())

	// Public routes
	router.GET("/health", healthHandler.Check)
	router.POST("/api/login", authHandler.Login)

	// Rate-limited route (brute-force protection on join)
	joinGroup := router.Group("/api")
	joinGroup.Use(middleware.RateLimit(5, time.Minute))
	joinGroup.POST("/join", sessionHandler.Join)

	// Authenticated routes
	authGroup := router.Group("/api")
	authGroup.Use(middleware.Auth(authSvc))
	authGroup.POST("/session", sessionHandler.Create)
	authGroup.GET("/session", sessionHandler.Get)
	authGroup.DELETE("/session", sessionHandler.Delete)
	authGroup.POST("/session/refresh", sessionHandler.RefreshKey)

	// Serve React app static files (built app/dist/)
	staticDir := cfg.StaticDir
	if staticDir == "" {
		staticDir = filepath.Join("..", "app", "dist")
	}
	if _, err := os.Stat(staticDir); err == nil {
		router.Static("/assets", filepath.Join(staticDir, "assets"))
		router.StaticFile("/", filepath.Join(staticDir, "index.html"))
		// SPA fallback: serve index.html for non-API, non-asset routes
		router.NoRoute(func(c *gin.Context) {
			c.File(filepath.Join(staticDir, "index.html"))
		})
		slog.Info("serving static files", "dir", staticDir)
	}

	// Start server
	addr := fmt.Sprintf(":%d", cfg.Port)
	srv := &http.Server{
		Addr:    addr,
		Handler: router,
	}

	go func() {
		slog.Info("moviCast backend starting", "port", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			slog.Error("server failed", "error", err)
			os.Exit(1)
		}
	}()

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	slog.Info("shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		slog.Error("server forced to shutdown", "error", err)
	}

	slog.Info("server stopped")
}
