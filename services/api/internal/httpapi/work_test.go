package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"jiraiga/services-api/internal/config"
)

func TestWorkResourceMappings(t *testing.T) {
	cases := map[string]string{
		"quests":             "userstories",
		"user-stories":       "userstories",
		"objectives":         "tasks",
		"tasks":              "tasks",
		"members":            "memberships",
		"quest-statuses":     "userstory-statuses",
		"objective-statuses": "task-statuses",
	}
	for input, want := range cases {
		if got := workResources[input]; got != want {
			t.Errorf("workResources[%q] = %q, want %q", input, got, want)
		}
	}
}

func TestSafePathID(t *testing.T) {
	valid := []string{"12", "abc-123", "Project42"}
	invalid := []string{"", ".", "..", "../users", "a/b", "a?b", "%2e%2e"}
	for _, value := range valid {
		if !safePathID(value) {
			t.Errorf("safePathID(%q) = false, want true", value)
		}
	}
	for _, value := range invalid {
		if safePathID(value) {
			t.Errorf("safePathID(%q) = true, want false", value)
		}
	}
}

func TestWorkItemRouteIsRecognized(t *testing.T) {
	server := New(config.Config{TaigaBaseURL: "http://127.0.0.1:1"})
	request := httptest.NewRequest(http.MethodGet, "/api/v1/work/quests/456", nil)
	response := httptest.NewRecorder()

	server.Handler().ServeHTTP(response, request)

	if response.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want %d; body: %s", response.Code, http.StatusUnauthorized, response.Body.String())
	}
}
