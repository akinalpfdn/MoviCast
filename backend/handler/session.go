// Package handler contains HTTP endpoint handlers.
// session.go handles session CRUD and client join operations.
package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/akinalpfdn/moviCast/backend/model"
	"github.com/akinalpfdn/moviCast/backend/service"
)

// SessionHandler handles session management endpoints.
type SessionHandler struct {
	sessionSvc service.SessionService
	liveKitSvc service.LiveKitService
}

// NewSessionHandler creates a SessionHandler with the given services.
func NewSessionHandler(sessionSvc service.SessionService, liveKitSvc service.LiveKitService) *SessionHandler {
	return &SessionHandler{
		sessionSvc: sessionSvc,
		liveKitSvc: liveKitSvc,
	}
}

// Create starts a new sharing session and returns it with a LiveKit host token.
func (h *SessionHandler) Create(c *gin.Context) {
	username := c.GetString("username")

	session, err := h.sessionSvc.CreateSession(username)
	if err != nil {
		c.JSON(http.StatusConflict, model.ErrorResponse{
			Error: err.Error(),
		})
		return
	}

	token, err := h.liveKitSvc.GenerateHostToken(session.RoomName, username)
	if err != nil {
		h.sessionSvc.EndSession()
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{
			Error: "Failed to generate host token",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"session": session,
		"token":   token,
	})
}

// Get returns the currently active session info.
func (h *SessionHandler) Get(c *gin.Context) {
	session, err := h.sessionSvc.GetSession()
	if err != nil {
		c.JSON(http.StatusNotFound, model.ErrorResponse{
			Error: "No active session",
		})
		return
	}

	c.JSON(http.StatusOK, model.SessionResponse{Session: session})
}

// Delete ends the active session.
func (h *SessionHandler) Delete(c *gin.Context) {
	if err := h.sessionSvc.EndSession(); err != nil {
		c.JSON(http.StatusNotFound, model.ErrorResponse{
			Error: "No active session to end",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Session ended"})
}

// RefreshKey generates a new session key for the active session.
func (h *SessionHandler) RefreshKey(c *gin.Context) {
	key, err := h.sessionSvc.RefreshKey()
	if err != nil {
		c.JSON(http.StatusNotFound, model.ErrorResponse{
			Error: err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"key": key})
}

// Join validates a session key and returns a LiveKit client token.
func (h *SessionHandler) Join(c *gin.Context) {
	var req model.JoinRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.ErrorResponse{
			Error: "Session key is required",
		})
		return
	}

	valid, err := h.sessionSvc.ValidateKey(req.Key)
	if err != nil {
		c.JSON(http.StatusNotFound, model.ErrorResponse{
			Error: "No active session",
		})
		return
	}

	if !valid {
		c.JSON(http.StatusUnauthorized, model.ErrorResponse{
			Error: "Invalid session key",
		})
		return
	}

	session, _ := h.sessionSvc.GetSession()

	clientIdentity := "client-" + c.ClientIP()
	token, err := h.liveKitSvc.GenerateClientToken(session.RoomName, clientIdentity)
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.ErrorResponse{
			Error: "Failed to generate client token",
		})
		return
	}

	h.sessionSvc.IncrementClients()

	c.JSON(http.StatusOK, model.JoinResponse{
		Token:    token,
		RoomName: session.RoomName,
	})
}
