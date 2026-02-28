// Package config provides typed configuration loaded once at startup.
// All environment variables are read here — no env reads scattered in code.
package config

import (
	"fmt"
	"os"
	"strconv"
)

// Config holds all application configuration loaded from environment variables.
type Config struct {
	Port             int
	CORSOrigin       string
	Username         string
	PasswordHash     string
	JWTSecret        string
	LiveKitURL       string
	LiveKitAPIKey    string
	LiveKitAPISecret string
	StaticDir        string
}

// Load reads environment variables and returns a validated Config.
// Returns an error if any required variable is missing.
func Load() (*Config, error) {
	port := 8080
	if p := os.Getenv("PORT"); p != "" {
		parsed, err := strconv.Atoi(p)
		if err != nil {
			return nil, fmt.Errorf("invalid PORT value: %w", err)
		}
		port = parsed
	}

	cfg := &Config{
		Port:             port,
		CORSOrigin:       getEnvOrDefault("CORS_ORIGIN", "http://localhost:5173"),
		Username:         os.Getenv("MOVICAST_USERNAME"),
		PasswordHash:     os.Getenv("MOVICAST_PASSWORD_HASH"),
		JWTSecret:        os.Getenv("JWT_SECRET"),
		LiveKitURL:       os.Getenv("LIVEKIT_URL"),
		LiveKitAPIKey:    os.Getenv("LIVEKIT_API_KEY"),
		LiveKitAPISecret: os.Getenv("LIVEKIT_API_SECRET"),
		StaticDir:        os.Getenv("STATIC_DIR"),
	}

	if err := cfg.validate(); err != nil {
		return nil, err
	}

	return cfg, nil
}

// validate checks that all required configuration values are present.
func (c *Config) validate() error {
	required := map[string]string{
		"MOVICAST_USERNAME":    c.Username,
		"MOVICAST_PASSWORD_HASH": c.PasswordHash,
		"JWT_SECRET":           c.JWTSecret,
		"LIVEKIT_URL":          c.LiveKitURL,
		"LIVEKIT_API_KEY":      c.LiveKitAPIKey,
		"LIVEKIT_API_SECRET":   c.LiveKitAPISecret,
	}

	for name, value := range required {
		if value == "" {
			return fmt.Errorf("required environment variable %s is not set", name)
		}
	}

	return nil
}

func getEnvOrDefault(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
