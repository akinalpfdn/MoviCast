// Package service contains business logic behind interfaces.
// SessionService manages remote desktop sharing sessions.
// Uses in-memory storage with sync.RWMutex, abstracted behind an interface
// so it can be swapped to Redis/DB later (Repository Pattern).
package service

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"sync"
	"time"

	"github.com/akinalpfdn/moviCast/backend/model"
)

// SessionService defines the contract for session management operations.
type SessionService interface {
	// CreateSession starts a new sharing session for the host user.
	CreateSession(hostUser string) (*model.Session, error)
	// GetSession returns the currently active session, if any.
	GetSession() (*model.Session, error)
	// RefreshKey generates a new session key for the active session.
	RefreshKey() (string, error)
	// ValidateKey checks if the provided key matches the active session.
	ValidateKey(key string) (bool, error)
	// EndSession terminates the active session.
	EndSession() error
	// IncrementClients increases the connected client count.
	IncrementClients() error
	// DecrementClients decreases the connected client count.
	DecrementClients() error
}

type sessionService struct {
	mu      sync.RWMutex
	session *model.Session
}

// NewSessionService creates a SessionService with in-memory storage.
func NewSessionService() SessionService {
	return &sessionService{}
}

func (s *sessionService) CreateSession(hostUser string) (*model.Session, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.session != nil && s.session.Status == "active" {
		return nil, errors.New("a session is already active")
	}

	key, err := generateKey()
	if err != nil {
		return nil, err
	}

	roomName := "movicast-" + generateShortID()

	s.session = &model.Session{
		Key:              key,
		HostUser:         hostUser,
		RoomName:         roomName,
		CreatedAt:        time.Now(),
		Status:           "active",
		ConnectedClients: 0,
	}

	return s.session, nil
}

func (s *sessionService) GetSession() (*model.Session, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	if s.session == nil {
		return nil, errors.New("no active session")
	}

	return s.session, nil
}

func (s *sessionService) RefreshKey() (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.session == nil || s.session.Status != "active" {
		return "", errors.New("no active session to refresh")
	}

	key, err := generateKey()
	if err != nil {
		return "", err
	}

	s.session.Key = key
	return key, nil
}

func (s *sessionService) ValidateKey(key string) (bool, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	if s.session == nil || s.session.Status != "active" {
		return false, errors.New("no active session")
	}

	return s.session.Key == key, nil
}

func (s *sessionService) EndSession() error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.session == nil {
		return errors.New("no active session")
	}

	s.session.Status = "ended"
	s.session = nil
	return nil
}

func (s *sessionService) IncrementClients() error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.session == nil || s.session.Status != "active" {
		return errors.New("no active session")
	}

	s.session.ConnectedClients++
	return nil
}

func (s *sessionService) DecrementClients() error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.session == nil {
		return errors.New("no active session")
	}

	if s.session.ConnectedClients > 0 {
		s.session.ConnectedClients--
	}

	return nil
}

// generateKey creates a cryptographically random 32-character hex string.
func generateKey() (string, error) {
	bytes := make([]byte, 16)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}

// generateShortID creates a short random identifier for room names.
func generateShortID() string {
	bytes := make([]byte, 4)
	rand.Read(bytes)
	return hex.EncodeToString(bytes)
}
