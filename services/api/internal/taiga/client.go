package taiga

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type Client struct {
	baseURL string
	http    *http.Client
}

type User struct {
	ID       int    `json:"id"`
	Username string `json:"username"`
	FullName string `json:"full_name"`
}

type RefreshResponse struct {
	AuthToken string `json:"auth_token"`
	Refresh   string `json:"refresh"`
}

func NewClient(baseURL string) *Client {
	return &Client{
		baseURL: strings.TrimRight(baseURL, "/"),
		http:    &http.Client{Timeout: 30 * time.Second},
	}
}

func (c *Client) Validate(ctx context.Context, accessToken, sessionID string) (User, error) {
	var user User
	_, err := c.Do(ctx, http.MethodGet, "/api/v1/users/me", nil, accessToken, sessionID, &user)
	return user, err
}

func (c *Client) Refresh(ctx context.Context, refreshToken string) (RefreshResponse, error) {
	var result RefreshResponse
	body, err := json.Marshal(map[string]string{"refresh": refreshToken})
	if err != nil {
		return result, err
	}
	_, err = c.Do(ctx, http.MethodPost, "/api/v1/auth/refresh", body, "", "", &result)
	if err != nil {
		return result, err
	}
	if result.AuthToken == "" {
		return result, fmt.Errorf("Taiga refresh response did not contain auth_token")
	}
	return result, nil
}

func (c *Client) Do(ctx context.Context, method, path string, body []byte, accessToken, sessionID string, output any) (int, error) {
	contentType := ""
	if body != nil {
		contentType = "application/json"
	}
	resp, err := c.Request(ctx, method, path, body, accessToken, sessionID, contentType)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()

	data, err := io.ReadAll(io.LimitReader(resp.Body, 16<<20))
	if err != nil {
		return resp.StatusCode, err
	}
	if output != nil && len(data) > 0 {
		if err := json.Unmarshal(data, output); err != nil && resp.StatusCode < 400 {
			return resp.StatusCode, err
		}
	}
	if resp.StatusCode >= 400 {
		return resp.StatusCode, fmt.Errorf("Taiga returned HTTP %d: %s", resp.StatusCode, safeBody(data))
	}
	return resp.StatusCode, nil
}

func (c *Client) Request(ctx context.Context, method, path string, body []byte, accessToken, sessionID, contentType string) (*http.Response, error) {
	target, err := url.Parse(c.baseURL + path)
	if err != nil {
		return nil, err
	}
	var reader io.Reader
	if body != nil {
		reader = bytes.NewReader(body)
	}
	req, err := http.NewRequestWithContext(ctx, method, target.String(), reader)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/json")
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}
	if accessToken != "" {
		req.Header.Set("Authorization", "Bearer "+accessToken)
	}
	if sessionID != "" {
		req.Header.Set("x-session-id", sessionID)
	}
	return c.http.Do(req)
}

func safeBody(data []byte) string {
	const max = 500
	value := strings.TrimSpace(string(data))
	if len(value) > max {
		value = value[:max]
	}
	return value
}
