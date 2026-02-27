// Package service contains business logic behind interfaces.
// LiveKitService handles LiveKit access token generation for host and client participants.
package service

import (
	"time"

	"github.com/livekit/protocol/auth"
)

// LiveKitService defines the contract for LiveKit token generation.
type LiveKitService interface {
	// GenerateHostToken creates a token with publish permissions for the host.
	GenerateHostToken(roomName, identity string) (string, error)
	// GenerateClientToken creates a token with subscribe permissions for the client.
	GenerateClientToken(roomName, identity string) (string, error)
}

type liveKitService struct {
	apiKey    string
	apiSecret string
}

// NewLiveKitService creates a LiveKitService with the given API credentials.
func NewLiveKitService(apiKey, apiSecret string) LiveKitService {
	return &liveKitService{
		apiKey:    apiKey,
		apiSecret: apiSecret,
	}
}

func (s *liveKitService) GenerateHostToken(roomName, identity string) (string, error) {
	at := auth.NewAccessToken(s.apiKey, s.apiSecret)

	grant := &auth.VideoGrant{
		RoomJoin:     true,
		Room:         roomName,
		CanPublish:   boolPtr(true),
		CanSubscribe: boolPtr(true),
		CanPublishData: boolPtr(true),
	}

	at.AddGrant(grant).
		SetIdentity(identity).
		SetValidFor(24 * time.Hour)

	return at.ToJWT()
}

func (s *liveKitService) GenerateClientToken(roomName, identity string) (string, error) {
	at := auth.NewAccessToken(s.apiKey, s.apiSecret)

	grant := &auth.VideoGrant{
		RoomJoin:     true,
		Room:         roomName,
		CanPublish:   boolPtr(false),
		CanSubscribe: boolPtr(true),
		CanPublishData: boolPtr(true),
	}

	at.AddGrant(grant).
		SetIdentity(identity).
		SetValidFor(8 * time.Hour)

	return at.ToJWT()
}

func boolPtr(b bool) *bool {
	return &b
}
