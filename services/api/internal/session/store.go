package session

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"sync"
	"time"
)

var ErrNotFound = errors.New("session not found")

// TaigaSession contains secrets and must never be serialized to the frontend.
type TaigaSession struct {
	ID           string
	SessionID    string
	UserID       int
	Username     string
	FullName     string
	ExpiresAt    time.Time
	accessToken  string
	refreshToken string
	refreshMu    sync.Mutex
	tokenMu      sync.RWMutex
}

// Tokens returns a consistent snapshot of the Taiga credentials.
func (s *TaigaSession) Tokens() (accessToken, refreshToken string) {
	s.tokenMu.RLock()
	defer s.tokenMu.RUnlock()
	return s.accessToken, s.refreshToken
}

// SetTokens updates credentials while retaining a refresh token omitted by Taiga.
func (s *TaigaSession) SetTokens(accessToken, refreshToken string) {
	s.tokenMu.Lock()
	defer s.tokenMu.Unlock()
	s.accessToken = accessToken
	if refreshToken != "" {
		s.refreshToken = refreshToken
	}
}

// LockRefresh serializes refresh operations for this session.
func (s *TaigaSession) LockRefresh() {
	s.refreshMu.Lock()
}

// UnlockRefresh releases the session refresh lock.
func (s *TaigaSession) UnlockRefresh() {
	s.refreshMu.Unlock()
}

type Store struct {
	mu       sync.RWMutex
	sessions map[string]*TaigaSession
}

func NewStore() *Store {
	return &Store{sessions: make(map[string]*TaigaSession)}
}

func NewID() (string, error) {
	bytes := make([]byte, 32)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}

func (s *Store) Put(item *TaigaSession) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.sessions[item.ID] = item
}

func (s *Store) Get(id string) (*TaigaSession, error) {
	s.mu.RLock()
	item := s.sessions[id]
	s.mu.RUnlock()
	if item == nil || time.Now().After(item.ExpiresAt) {
		if item != nil {
			s.Delete(id)
		}
		return nil, ErrNotFound
	}
	return item, nil
}

func (s *Store) Delete(id string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.sessions, id)
}
