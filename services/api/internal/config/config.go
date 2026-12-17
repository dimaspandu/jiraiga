package config

import (
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	APIAddr        string
	TaigaBaseURL   string
	AllowedOrigins []string
	CookieSecure   bool
	SessionTTL     time.Duration
}

func Load() Config {
	return Config{
		APIAddr:        env("API_ADDR", ":8080"),
		TaigaBaseURL:   strings.TrimRight(env("TAIGA_BASE_URL", "https://projects.digitaltelkom.id"), "/"),
		AllowedOrigins: split(env("CORS_ALLOWED_ORIGINS", "http://localhost:5173")),
		CookieSecure:   envBool("COOKIE_SECURE", false),
		SessionTTL:     time.Duration(envInt("SESSION_TTL_HOURS", 24)) * time.Hour,
	}
}

func env(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func envBool(key string, fallback bool) bool {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback
	}
	parsed, err := strconv.ParseBool(value)
	if err != nil {
		return fallback
	}
	return parsed
}

func envInt(key string, fallback int) int {
	value := strings.TrimSpace(os.Getenv(key))
	parsed, err := strconv.Atoi(value)
	if err != nil || parsed <= 0 {
		return fallback
	}
	return parsed
}

func split(value string) []string {
	var values []string
	for _, item := range strings.Split(value, ",") {
		if item = strings.TrimSpace(item); item != "" {
			values = append(values, item)
		}
	}
	return values
}
