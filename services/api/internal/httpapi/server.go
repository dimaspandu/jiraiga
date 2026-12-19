package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"strings"

	"jiraiga/services-api/internal/application"
	"jiraiga/services-api/internal/config"
	"jiraiga/services-api/internal/session"
)

const cookieName = "jiraiga_session"

type Server struct {
	config       config.Config
	app          *application.SessionService
	proxyService *application.ProxyService
	mux          *http.ServeMux
}

type connectRequest struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	SessionID    string `json:"session_id"`
}

type safeUser struct {
	ID       int    `json:"id"`
	Username string `json:"username"`
	FullName string `json:"full_name"`
}

func New(cfg config.Config, app *application.SessionService, proxyService *application.ProxyService) *Server {
	s := &Server{config: cfg, app: app, proxyService: proxyService, mux: http.NewServeMux()}
	s.routes()
	return s
}

func (s *Server) Handler() http.Handler {
	return s.cors(s.mux)
}

func (s *Server) routes() {
	s.mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	s.mux.HandleFunc("POST /api/v1/auth/connect", s.connect)
	s.mux.HandleFunc("GET /api/v1/auth/me", s.me)
	s.mux.HandleFunc("POST /api/v1/auth/refresh", s.refresh)
	s.mux.HandleFunc("DELETE /api/v1/auth", s.disconnect)
	s.mux.HandleFunc("GET /api/v1/taiga/status", s.status)
	s.mux.HandleFunc("GET /api/v1/taiga/projects", s.proxyProjects)
	s.mux.HandleFunc("/api/v1/work/", s.workProxy)
	s.mux.HandleFunc("/api/v1/taiga/", s.proxy)
}

func (s *Server) connect(w http.ResponseWriter, r *http.Request) {
	var input connectRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&input); err != nil {
		writeError(w, 400, "Invalid JSON body")
		return
	}
	item, err := s.app.Connect(r.Context(), input.AccessToken, input.RefreshToken, input.SessionID)
	if err != nil {
		if errors.Is(err, application.ErrInvalidCredentials) {
			writeError(w, 400, "access_token, refresh_token, and session_id are required")
			return
		}
		if errors.Is(err, application.ErrCreateSession) {
			writeError(w, 500, "Could not create session")
			return
		}
		writeError(w, 401, "Could not validate Taiga session")
		return
	}
	s.setSessionCookie(w, item.ID, int(s.config.SessionTTL.Seconds()))
	writeJSON(w, 200, map[string]any{"connected": true, "user": safeUser{ID: item.UserID, Username: item.Username, FullName: item.FullName}})
}

func (s *Server) me(w http.ResponseWriter, r *http.Request) {
	item, ok := s.current(w, r)
	if !ok {
		return
	}
	writeJSON(w, 200, map[string]any{"connected": true, "user": safeUser{ID: item.UserID, Username: item.Username, FullName: item.FullName}})
}

func (s *Server) refresh(w http.ResponseWriter, r *http.Request) {
	item, ok := s.current(w, r)
	if !ok {
		return
	}
	if err := s.refreshSession(r.Context(), item); err != nil {
		s.expire(w, item.ID)
		writeError(w, 401, "Taiga session expired; reconnect with fresh credentials")
		return
	}
	writeJSON(w, 200, map[string]bool{"refreshed": true})
}

func (s *Server) disconnect(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie(cookieName); err == nil {
		s.app.Disconnect(cookie.Value)
	}
	s.setSessionCookie(w, "", -1)
	w.WriteHeader(http.StatusNoContent)
}

func (s *Server) status(w http.ResponseWriter, r *http.Request) {
	item, ok := s.current(w, r)
	if !ok {
		return
	}
	err := s.app.Check(r.Context(), item)
	if err != nil {
		writeJSON(w, 200, map[string]any{"connected": false})
		return
	}
	writeJSON(w, 200, map[string]any{"connected": true, "username": item.Username})
}

func (s *Server) proxyProjects(w http.ResponseWriter, r *http.Request) {
	s.proxyPath(w, r, "/api/v1/projects"+queryString(r))
}

func (s *Server) proxy(w http.ResponseWriter, r *http.Request) {
	path := strings.TrimPrefix(r.URL.Path, "/api/v1/taiga")
	if path == "" || strings.Contains(path, "..") {
		writeError(w, 400, "Invalid Taiga API path")
		return
	}
	s.proxyPath(w, r, "/api/v1"+path+queryString(r))
}

func (s *Server) proxyPath(w http.ResponseWriter, r *http.Request, upstreamPath string) {
	item, ok := s.current(w, r)
	if !ok {
		return
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 8<<20))
	if err != nil {
		writeError(w, 413, "Request body too large")
		return
	}
	data, err := s.proxyService.Forward(r.Context(), item, r.Method, upstreamPath, body, r.Header.Get("Content-Type"))
	if err != nil {
		if errors.Is(err, application.ErrTaigaSessionExpired) {
			s.expire(w, item.ID)
			writeError(w, 401, "Taiga session expired; reconnect with fresh credentials")
			return
		}
		log.Printf("Taiga proxy request failed: %v", err)
		writeError(w, 502, "Taiga request failed")
		return
	}
	defer data.Body.Close()
	copyResponseHeaders(w, data.Header)
	w.WriteHeader(data.StatusCode)
	_, _ = io.Copy(w, data.Body)
}

func (s *Server) refreshSession(ctx context.Context, item *session.TaigaSession) error {
	return s.app.Refresh(ctx, item)
}

func (s *Server) current(w http.ResponseWriter, r *http.Request) (*session.TaigaSession, bool) {
	cookie, err := r.Cookie(cookieName)
	if err != nil {
		writeError(w, 401, "Not connected to Taiga")
		return nil, false
	}
	item, err := s.app.Get(cookie.Value)
	if err != nil {
		s.expire(w, cookie.Value)
		writeError(w, 401, "Jiraiga session expired")
		return nil, false
	}
	return item, true
}

func (s *Server) expire(w http.ResponseWriter, id string) {
	s.app.Disconnect(id)
	s.setSessionCookie(w, "", -1)
}

func (s *Server) setSessionCookie(w http.ResponseWriter, value string, maxAge int) {
	http.SetCookie(w, &http.Cookie{
		Name:     cookieName,
		Value:    value,
		Path:     "/",
		HttpOnly: true,
		Secure:   s.config.CookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   maxAge,
	})
}

func (s *Server) cors(next http.Handler) http.Handler {
	allowed := make(map[string]bool)
	for _, origin := range s.config.AllowedOrigins {
		allowed[origin] = true
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if allowed[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			w.Header().Add("Vary", "Origin")
		}
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func copyResponseHeaders(w http.ResponseWriter, headers http.Header) {
	for _, key := range []string{"Content-Type", "Content-Disposition", "Cache-Control", "ETag", "Last-Modified", "Location", "X-Pagination-Count", "X-Pagination-Page", "X-Pagination-Limit"} {
		if value := headers.Get(key); value != "" {
			w.Header().Set(key, value)
		}
	}
}

func queryString(r *http.Request) string {
	if r.URL.RawQuery == "" {
		return ""
	}
	return "?" + r.URL.RawQuery
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}
func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
