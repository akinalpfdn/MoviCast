// Package service contains business logic behind interfaces.
// AuthService handles user authentication and JWT token management.
package service

import (
	"errors"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

// AuthService defines the contract for authentication operations.
type AuthService interface {
	// ValidateCredentials checks username/password against stored credentials.
	ValidateCredentials(username, password string) (bool, error)
	// GenerateToken creates a signed JWT for the given username.
	GenerateToken(username string) (string, error)
	// ValidateToken parses and validates a JWT string, returning the claims.
	ValidateToken(tokenStr string) (*Claims, error)
}

// Claims holds JWT payload data.
type Claims struct {
	Username string `json:"username"`
	jwt.RegisteredClaims
}

type authService struct {
	username     string
	passwordHash string
	jwtSecret    []byte
}

// NewAuthService creates an AuthService with the configured credentials and secret.
func NewAuthService(username, passwordHash, jwtSecret string) AuthService {
	return &authService{
		username:     username,
		passwordHash: passwordHash,
		jwtSecret:    []byte(jwtSecret),
	}
}

func (s *authService) ValidateCredentials(username, password string) (bool, error) {
	if username != s.username {
		return false, nil
	}

	err := bcrypt.CompareHashAndPassword([]byte(s.passwordHash), []byte(password))
	if err != nil {
		if errors.Is(err, bcrypt.ErrMismatchedHashAndPassword) {
			return false, nil
		}
		return false, err
	}

	return true, nil
}

func (s *authService) GenerateToken(username string) (string, error) {
	claims := &Claims{
		Username: username,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(s.jwtSecret)
}

func (s *authService) ValidateToken(tokenStr string) (*Claims, error) {
	claims := &Claims{}

	token, err := jwt.ParseWithClaims(tokenStr, claims, func(t *jwt.Token) (interface{}, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, errors.New("unexpected signing method")
		}
		return s.jwtSecret, nil
	})

	if err != nil {
		return nil, err
	}

	if !token.Valid {
		return nil, errors.New("invalid token")
	}

	return claims, nil
}
