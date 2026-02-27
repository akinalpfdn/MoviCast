// Package model defines request/response structures for the API.
package model

import "time"

// Session represents an active remote desktop sharing session.
type Session struct {
	Key              string    `json:"key"`
	HostUser         string    `json:"hostUser"`
	RoomName         string    `json:"roomName"`
	CreatedAt        time.Time `json:"createdAt"`
	Status           string    `json:"status"`
	ConnectedClients int       `json:"connectedClients"`
}

// JoinRequest represents the payload for POST /api/join.
type JoinRequest struct {
	Key string `json:"key" binding:"required"`
}

// JoinResponse is returned after successfully joining a session.
type JoinResponse struct {
	Token    string `json:"token"`
	RoomName string `json:"roomName"`
}

// SessionResponse wraps a session for API responses.
type SessionResponse struct {
	Session *Session `json:"session"`
}

// LiveKitTokenResponse holds a LiveKit access token for the host.
type LiveKitTokenResponse struct {
	Token    string `json:"token"`
	RoomName string `json:"roomName"`
}
