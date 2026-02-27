// Package handler contains HTTP endpoint handlers.
// auth.go handles user login via POST /api/login.
package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/akinalpfdn/moviCast/backend/model"
	"github.com/akinalpfdn/moviCast/backend/service"
)

// AuthHandler handles authentication endpoints.
type AuthHandler struct {
	authSvc service.AuthService
}

// NewAuthHandler creates an AuthHandler with the given AuthService.
func NewAuthHandler(authSvc service.AuthService) *AuthHandler {
	return &AuthHandler{authSvc: authSvc}
}

// Login validates credentials and returns a JWT token.
func (h *AuthHandler) Login(c *gin.Context) {
	var req model.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.ErrorResponse{
			Error: "Username and password are required",
		})
		return
	}

	valid, err := h.authSvc.ValidateCredentials(req.Username, req.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{
			Error: "Authentication service error",
		})
		return
	}

	if !valid {
		c.JSON(http.StatusUnauthorized, model.ErrorResponse{
			Error: "Invalid username or password",
		})
		return
	}

	token, err := h.authSvc.GenerateToken(req.Username)
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{
			Error: "Failed to generate authentication token",
		})
		return
	}

	c.JSON(http.StatusOK, model.TokenResponse{Token: token})
}
