package taiga

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestRequestForwardsMethodHeadersAndBody(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPatch {
			t.Errorf("method = %q, want PATCH", r.Method)
		}
		if got := r.Header.Get("Authorization"); got != "Bearer access" {
			t.Errorf("Authorization = %q, want %q", got, "Bearer access")
		}
		if got := r.Header.Get("x-session-id"); got != "session" {
			t.Errorf("x-session-id = %q, want %q", got, "session")
		}
		if got := r.Header.Get("Content-Type"); got != "application/json" {
			t.Errorf("Content-Type = %q, want application/json", got)
		}
		body, err := io.ReadAll(r.Body)
		if err != nil {
			t.Errorf("read request body: %v", err)
		}
		if string(body) != `{"status":2}` {
			t.Errorf("body = %q, want status update payload", body)
		}
		w.WriteHeader(http.StatusNoContent)
	}))
	defer server.Close()

	client := NewClient(server.URL)
	response, err := client.Request(context.Background(), http.MethodPatch, "/api/v1/tasks/1", []byte(`{"status":2}`), "access", "session", "application/json")
	if err != nil {
		t.Fatalf("Request() error = %v", err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusNoContent {
		t.Fatalf("Request() status = %d, want %d", response.StatusCode, http.StatusNoContent)
	}
}

func TestDoDecodesSuccessfulJSONResponse(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(w, `{"id":7,"username":"ada","full_name":"Ada Lovelace"}`)
	}))
	defer server.Close()

	client := NewClient(server.URL)
	var user User
	status, err := client.Do(context.Background(), http.MethodGet, "/api/v1/users/me", nil, "access", "session", &user)
	if err != nil {
		t.Fatalf("Do() error = %v", err)
	}
	if status != http.StatusOK || user.ID != 7 || user.Username != "ada" {
		t.Fatalf("Do() = status %d, user %+v", status, user)
	}
}

func TestSafeBodyTrimsAndLimitsResponseText(t *testing.T) {
	if got := safeBody([]byte("  upstream error \n")); got != "upstream error" {
		t.Fatalf("safeBody() = %q, want trimmed text", got)
	}
	if got := safeBody([]byte(strings.Repeat("x", 501))); len(got) != 500 {
		t.Fatalf("safeBody() length = %d, want 500", len(got))
	}
}
