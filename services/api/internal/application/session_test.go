package application

import (
	"context"
	"errors"
	"testing"
	"time"

	"jiraiga/services-api/internal/session"
	"jiraiga/services-api/internal/taiga"
)

type fakeTaigaAuthenticator struct {
	user             taiga.User
	refreshResponse  taiga.RefreshResponse
	validationError  error
	refreshError     error
	validated        bool
	refreshCallCount int
	lastRefreshToken string
}

func (f *fakeTaigaAuthenticator) Validate(_ context.Context, accessToken, sessionID string) (taiga.User, error) {
	f.validated = accessToken != "" && sessionID != ""
	return f.user, f.validationError
}

func (f *fakeTaigaAuthenticator) Refresh(_ context.Context, refreshToken string) (taiga.RefreshResponse, error) {
	f.refreshCallCount++
	f.lastRefreshToken = refreshToken
	return f.refreshResponse, f.refreshError
}

func TestConnectValidatesAndStoresSession(t *testing.T) {
	store := session.NewStore()
	authenticator := &fakeTaigaAuthenticator{user: taiga.User{ID: 42, Username: "ada", FullName: "Ada Lovelace"}}
	service := NewSessionService(store, authenticator, time.Hour)

	item, err := service.Connect(context.Background(), "access", "refresh", "session")
	if err != nil {
		t.Fatalf("Connect() error = %v", err)
	}
	if !authenticator.validated {
		t.Fatal("Connect() did not validate the Taiga credentials")
	}
	if item.UserID != 42 || item.Username != "ada" {
		t.Fatalf("Connect() user = (%d, %q), want (42, %q)", item.UserID, item.Username, "ada")
	}
	if time.Until(item.ExpiresAt) <= 0 {
		t.Fatal("Connect() returned an already expired session")
	}
	accessToken, refreshToken := item.Tokens()
	if accessToken != "access" || refreshToken != "refresh" {
		t.Fatalf("stored tokens = (%q, %q), want (access, refresh)", accessToken, refreshToken)
	}
	if _, err := service.Get(item.ID); err != nil {
		t.Fatalf("session was not stored: %v", err)
	}
}

func TestConnectRejectsMissingCredentialsBeforeValidation(t *testing.T) {
	authenticator := &fakeTaigaAuthenticator{}
	service := NewSessionService(session.NewStore(), authenticator, time.Hour)

	_, err := service.Connect(context.Background(), "", "refresh", "session")
	if !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("Connect() error = %v, want ErrInvalidCredentials", err)
	}
	if authenticator.validated {
		t.Fatal("Connect() validated incomplete credentials")
	}
}

func TestRefreshRotatesTokensAndKeepsRefreshTokenWhenOmitted(t *testing.T) {
	item := &session.TaigaSession{}
	item.SetTokens("old-access", "old-refresh")
	authenticator := &fakeTaigaAuthenticator{refreshResponse: taiga.RefreshResponse{AuthToken: "new-access"}}
	service := NewSessionService(session.NewStore(), authenticator, time.Hour)

	if err := service.Refresh(context.Background(), item); err != nil {
		t.Fatalf("Refresh() error = %v", err)
	}
	accessToken, refreshToken := item.Tokens()
	if accessToken != "new-access" || refreshToken != "old-refresh" {
		t.Fatalf("tokens after refresh = (%q, %q), want (new-access, old-refresh)", accessToken, refreshToken)
	}
	if authenticator.lastRefreshToken != "old-refresh" {
		t.Fatalf("Refresh() used token %q, want old-refresh", authenticator.lastRefreshToken)
	}
}

func TestRefreshIfTokenUnchangedSkipsStaleRefresh(t *testing.T) {
	item := &session.TaigaSession{}
	item.SetTokens("new-access", "new-refresh")
	authenticator := &fakeTaigaAuthenticator{}
	service := NewSessionService(session.NewStore(), authenticator, time.Hour)

	if err := service.RefreshIfTokenUnchanged(context.Background(), item, "old-access"); err != nil {
		t.Fatalf("RefreshIfTokenUnchanged() error = %v", err)
	}
	if authenticator.refreshCallCount != 0 {
		t.Fatalf("refresh calls = %d, want 0", authenticator.refreshCallCount)
	}
}
