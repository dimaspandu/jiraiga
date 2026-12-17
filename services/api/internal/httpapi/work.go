package httpapi

import (
	"net/http"
	"net/url"
	"strings"
)

// workResources maps Jiraiga's frontend vocabulary to Taiga's REST resources.
// The response and request payloads remain Taiga-native to avoid lossy mapping.
var workResources = map[string]string{
	"epics":               "epics",
	"quests":              "userstories",
	"user-stories":        "userstories",
	"objectives":          "tasks",
	"tasks":               "tasks",
	"members":             "memberships",
	"memberships":         "memberships",
	"users":               "users",
	"milestones":          "milestones",
	"quest-statuses":      "userstory-statuses",
	"user-story-statuses": "userstory-statuses",
	"objective-statuses":  "task-statuses",
	"task-statuses":       "task-statuses",
	"priorities":          "priorities",
	"severities":          "severities",
}

// workProxy exposes stable Jiraiga resource names while retaining Taiga's
// native REST semantics. It intentionally does not reshape upstream payloads.
func (s *Server) workProxy(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodPost && r.Method != http.MethodPut && r.Method != http.MethodPatch && r.Method != http.MethodDelete {
		writeError(w, http.StatusMethodNotAllowed, "Method not allowed")
		return
	}

	parts := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
	// /api/v1/work/projects/{projectID}/{resource}
	if len(parts) == 6 && parts[3] == "projects" {
		projectID, resource := parts[4], parts[5]
		taigaResource, ok := workResources[resource]
		if !ok || !safePathID(projectID) {
			writeError(w, http.StatusNotFound, "Unknown work resource or project")
			return
		}
		query := r.URL.Query()
		if query.Get("project") == "" {
			query.Set("project", projectID)
		}
		s.proxyPath(w, r, "/api/v1/"+taigaResource+"?"+query.Encode())
		return
	}

	// /api/v1/work/{resource}/{id}
	if len(parts) == 5 && parts[2] == "work" {
		taigaResource, ok := workResources[parts[3]]
		if !ok || !safePathID(parts[4]) {
			writeError(w, http.StatusNotFound, "Unknown work resource or item")
			return
		}
		s.proxyPath(w, r, "/api/v1/"+taigaResource+"/"+url.PathEscape(parts[4])+queryString(r))
		return
	}

	writeError(w, http.StatusNotFound, "Unknown work API route")
}

func safePathID(value string) bool {
	if value == "" || value == "." || value == ".." {
		return false
	}
	for _, char := range value {
		if !(char >= 'a' && char <= 'z' || char >= 'A' && char <= 'Z' || char >= '0' && char <= '9' || char == '-') {
			return false
		}
	}
	return true
}
