// Package handler contains HTTP endpoint handlers.
// health.go provides a simple health check endpoint for monitoring.
package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// HealthHandler serves health check requests.
type HealthHandler struct{}

// NewHealthHandler creates a HealthHandler.
func NewHealthHandler() *HealthHandler {
	return &HealthHandler{}
}

// Check responds with the server status.
func (h *HealthHandler) Check(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}
