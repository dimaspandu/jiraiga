package application

import (
	"context"
	"errors"
	"time"

	"jiraiga/services-api/internal/session"
	"jiraiga/services-api/internal/taiga"
)

var (
	ErrInvalidCredentials = errors.New("invalid Taiga credentials")
	ErrCreateSession      = errors.New("could not create Jiraiga session")
)

type SessionRepository interface {
	Put(*session.TaigaSession)
	Get(string) (*session.TaigaSession, error)
	Delete(string)
}

type TaigaAuthenticator interface {
	Validate(context.Context, string, string) (taiga.User, error)
	Refresh(context.Context, string) (taiga.RefreshResponse, error)
}

// SessionService contains application flows for creating and refreshing sessions.
type SessionService struct {
	sessions SessionRepository
	taiga    TaigaAuthenticator
	ttl      time.Duration
}

func NewSessionService(sessions SessionRepository, taigaClient TaigaAuthenticator, ttl time.Duration) *SessionService {
	return &SessionService{sessions: sessions, taiga: taigaClient, ttl: ttl}
}

func (s *SessionService) Connect(ctx context.Context, accessToken, refreshToken, sessionID string) (*session.TaigaSession, error) {
	if accessToken == "" || refreshToken == "" || sessionID == "" {
		return nil, ErrInvalidCredentials
	}
	user, err := s.taiga.Validate(ctx, accessToken, sessionID)
	if err != nil {
		return nil, err
	}
	id, err := session.NewID()
	if err != nil {
		return nil, errors.Join(ErrCreateSession, err)
	}
	item := &session.TaigaSession{
		ID:        id,
		SessionID: sessionID,
		UserID:    user.ID,
		Username:  user.Username,
		FullName:  user.FullName,
		ExpiresAt: time.Now().Add(s.ttl),
	}
	item.SetTokens(accessToken, refreshToken)
	s.sessions.Put(item)
	return item, nil
}

func (s *SessionService) Get(id string) (*session.TaigaSession, error) {
	return s.sessions.Get(id)
}

func (s *SessionService) Disconnect(id string) {
	s.sessions.Delete(id)
}

func (s *SessionService) Check(ctx context.Context, item *session.TaigaSession) error {
	accessToken, _ := item.Tokens()
	_, err := s.taiga.Validate(ctx, accessToken, item.SessionID)
	return err
}

func (s *SessionService) Refresh(ctx context.Context, item *session.TaigaSession) error {
	item.LockRefresh()
	defer item.UnlockRefresh()

	_, refreshToken := item.Tokens()
	result, err := s.taiga.Refresh(ctx, refreshToken)
	if err != nil {
		return err
	}
	item.SetTokens(result.AuthToken, result.Refresh)
	return nil
}

func (s *SessionService) RefreshIfTokenUnchanged(ctx context.Context, item *session.TaigaSession, usedToken string) error {
	item.LockRefresh()
	defer item.UnlockRefresh()

	accessToken, refreshToken := item.Tokens()
	if accessToken != usedToken {
		return nil
	}
	result, err := s.taiga.Refresh(ctx, refreshToken)
	if err != nil {
		return err
	}
	item.SetTokens(result.AuthToken, result.Refresh)
	return nil
}
