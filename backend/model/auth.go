// Package model defines request/response structures for the API.
// All structs use JSON tags and validation tags for Gin binding.
package model

// LoginRequest represents the payload for POST /api/login.
type LoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

// TokenResponse is returned after successful authentication.
type TokenResponse struct {
	Token string `json:"token"`
}

// ErrorResponse is a standard error payload returned by all endpoints.
type ErrorResponse struct {
	Error string `json:"error"`
}
