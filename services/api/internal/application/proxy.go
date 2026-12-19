package application

import (
	"context"
	"errors"
	"net/http"

	"jiraiga/services-api/internal/session"
)

var ErrTaigaSessionExpired = errors.New("Taiga session expired")

type TaigaRequester interface {
	Request(context.Context, string, string, []byte, string, string, string) (*http.Response, error)
}

type SessionRefresher interface {
	RefreshIfTokenUnchanged(context.Context, *session.TaigaSession, string) error
}

// ProxyService applies the session refresh policy around Taiga API requests.
type ProxyService struct {
	taiga    TaigaRequester
	sessions SessionRefresher
}

func NewProxyService(taigaClient TaigaRequester, sessions SessionRefresher) *ProxyService {
	return &ProxyService{taiga: taigaClient, sessions: sessions}
}

func (s *ProxyService) Forward(ctx context.Context, item *session.TaigaSession, method, path string, body []byte, contentType string) (*http.Response, error) {
	usedToken, _ := item.Tokens()
	response, err := s.request(ctx, item, method, path, body, contentType)
	if err != nil {
		return nil, err
	}
	if response.StatusCode != http.StatusUnauthorized {
		return response, nil
	}
	response.Body.Close()

	if err := s.sessions.RefreshIfTokenUnchanged(ctx, item, usedToken); err != nil {
		return nil, ErrTaigaSessionExpired
	}

	response, err = s.request(ctx, item, method, path, body, contentType)
	if err != nil {
		return nil, err
	}
	if response.StatusCode == http.StatusUnauthorized {
		response.Body.Close()
		return nil, ErrTaigaSessionExpired
	}
	return response, nil
}

func (s *ProxyService) request(ctx context.Context, item *session.TaigaSession, method, path string, body []byte, contentType string) (*http.Response, error) {
	accessToken, _ := item.Tokens()
	return s.taiga.Request(ctx, method, path, body, accessToken, item.SessionID, contentType)
}
