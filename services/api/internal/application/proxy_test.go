package application

import (
	"context"
	"io"
	"net/http"
	"strings"
	"testing"
	"time"

	"jiraiga/services-api/internal/session"
	"jiraiga/services-api/internal/taiga"
)

type fakeTaigaRequester struct {
	statuses []int
	tokens   []string
	requests int
}

func (f *fakeTaigaRequester) Request(_ context.Context, _, _ string, _ []byte, accessToken, _, _ string) (*http.Response, error) {
	f.tokens = append(f.tokens, accessToken)
	status := f.statuses[f.requests]
	f.requests++
	return &http.Response{StatusCode: status, Body: io.NopCloser(strings.NewReader("response")), Header: make(http.Header)}, nil
}

func TestProxyForwardRefreshesAndRetriesUnauthorizedRequest(t *testing.T) {
	item := &session.TaigaSession{SessionID: "session"}
	item.SetTokens("old-access", "old-refresh")
	requester := &fakeTaigaRequester{statuses: []int{http.StatusUnauthorized, http.StatusOK}}
	authenticator := &fakeTaigaAuthenticator{refreshResponse: taiga.RefreshResponse{AuthToken: "new-access", Refresh: "new-refresh"}}
	sessions := NewSessionService(session.NewStore(), authenticator, time.Hour)
	proxy := NewProxyService(requester, sessions)

	response, err := proxy.Forward(context.Background(), item, http.MethodGet, "/api/v1/projects", nil, "")
	if err != nil {
		t.Fatalf("Forward() error = %v", err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		t.Fatalf("Forward() status = %d, want %d", response.StatusCode, http.StatusOK)
	}
	if len(requester.tokens) != 2 || requester.tokens[0] != "old-access" || requester.tokens[1] != "new-access" {
		t.Fatalf("request tokens = %v, want [old-access new-access]", requester.tokens)
	}
	if authenticator.lastRefreshToken != "old-refresh" {
		t.Fatalf("refresh used %q, want old-refresh", authenticator.lastRefreshToken)
	}
}

func TestProxyForwardReturnsSessionExpiredAfterRefreshFailure(t *testing.T) {
	item := &session.TaigaSession{SessionID: "session"}
	item.SetTokens("old-access", "old-refresh")
	requester := &fakeTaigaRequester{statuses: []int{http.StatusUnauthorized}}
	authenticator := &fakeTaigaAuthenticator{refreshError: io.ErrUnexpectedEOF}
	sessions := NewSessionService(session.NewStore(), authenticator, time.Hour)
	proxy := NewProxyService(requester, sessions)

	_, err := proxy.Forward(context.Background(), item, http.MethodGet, "/api/v1/projects", nil, "")
	if err != ErrTaigaSessionExpired {
		t.Fatalf("Forward() error = %v, want ErrTaigaSessionExpired", err)
	}
}

func TestProxyForwardExpiresSessionWhenRetryRemainsUnauthorized(t *testing.T) {
	item := &session.TaigaSession{SessionID: "session"}
	item.SetTokens("old-access", "old-refresh")
	requester := &fakeTaigaRequester{statuses: []int{http.StatusUnauthorized, http.StatusUnauthorized}}
	authenticator := &fakeTaigaAuthenticator{refreshResponse: taiga.RefreshResponse{AuthToken: "new-access"}}
	sessions := NewSessionService(session.NewStore(), authenticator, time.Hour)
	proxy := NewProxyService(requester, sessions)

	_, err := proxy.Forward(context.Background(), item, http.MethodGet, "/api/v1/projects", nil, "")
	if err != ErrTaigaSessionExpired {
		t.Fatalf("Forward() error = %v, want ErrTaigaSessionExpired", err)
	}
	if requester.requests != 2 {
		t.Fatalf("request count = %d, want 2", requester.requests)
	}
}

func TestProxyForwardDoesNotRefreshNonUnauthorizedResponses(t *testing.T) {
	item := &session.TaigaSession{SessionID: "session"}
	item.SetTokens("access", "refresh")
	requester := &fakeTaigaRequester{statuses: []int{http.StatusForbidden}}
	authenticator := &fakeTaigaAuthenticator{}
	proxy := NewProxyService(requester, NewSessionService(session.NewStore(), authenticator, time.Hour))

	response, err := proxy.Forward(context.Background(), item, http.MethodGet, "/api/v1/projects", nil, "")
	if err != nil {
		t.Fatalf("Forward() error = %v", err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusForbidden {
		t.Fatalf("Forward() status = %d, want %d", response.StatusCode, http.StatusForbidden)
	}
	if authenticator.refreshCallCount != 0 {
		t.Fatalf("refresh calls = %d, want 0", authenticator.refreshCallCount)
	}
}
