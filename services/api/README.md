# Jiraiga Services API v0.4.0

Go standard-library API service that keeps Taiga credentials on the server and proxies Taiga API requests for the Jiraiga frontend.

## Requirements

- Go 1.23 or newer
- Network access to the self-hosted Taiga instance

## Run locally

```sh
# Optional: export the values you want to override.
export TAIGA_BASE_URL=https://projects.digitaltelkom.id
export API_ADDR=:8080
export CORS_ALLOWED_ORIGINS=http://localhost:5173
go run ./cmd/server
```

The service does not parse `.env` files; `.env.example` documents the supported environment variables.

The service listens on `http://localhost:8080` by default.

## Connect flow

1. Sign in to Taiga through the existing Microsoft SSO flow in the Taiga website.
2. Obtain the current access token, refresh token, and `x-session-id` from the authenticated Taiga browser session.
3. Enter those values in Jiraiga's connection screen. Do not paste credentials into source code, chat, or logs.
4. Jiraiga sends them to `POST /api/v1/auth/connect` over local HTTPS or localhost.
5. The API validates the access token using Taiga's `/api/v1/users/me` endpoint and stores all credentials in server memory. The browser receives only an HttpOnly Jiraiga session cookie.

Request:

```json
{
  "access_token": "...",
  "refresh_token": "...",
  "session_id": "..."
}
```

Response contains a safe user summary only; it never returns any Taiga credential.

## Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/auth/connect` | Connect using existing Taiga credentials |
| GET | `/api/v1/auth/me` | Get current Jiraiga session user |
| POST | `/api/v1/auth/refresh` | Manually refresh Taiga access token |
| DELETE | `/api/v1/auth` | Disconnect and clear session |
| GET | `/api/v1/taiga/status` | Check Taiga connection |
| GET | `/api/v1/taiga/projects` | List projects |
| ANY | `/api/v1/taiga/*` | Proxy a Taiga API path |

The proxy forwards `Authorization: Bearer <access token>` and `x-session-id`. It preserves query strings and request bodies. The browser cannot choose the upstream host.

## Token refresh

On an upstream 401, the API attempts one refresh using `POST /api/v1/auth/refresh` with `{ "refresh": "..." }`, then retries the original request once. Taiga refresh tokens may rotate; the API stores the returned `auth_token` and `refresh` values when present. Refresh calls use the standard Taiga refresh flow and do not forward `x-session-id` by default. This is intentional until the self-hosted deployment's actual refresh request has been inspected in DevTools.

Concurrent refresh attempts for one session are serialized. Session data is in memory and is lost when the process restarts; use a persistent encrypted store before multi-instance or production deployment.

## Security notes

- Never log access tokens, refresh tokens, or session IDs.
- The session cookie is HttpOnly and SameSite=Lax.
- Set `COOKIE_SECURE=true` behind HTTPS.
- Configure `CORS_ALLOWED_ORIGINS` narrowly.
- This version uses in-memory sessions; it is a local-development foundation, not a production session store.
- If any Taiga credential has been exposed, sign out of Taiga and establish a fresh browser session before reconnecting Jiraiga.

## Configuration

Environment variables are read directly by the process. The `.env` file is a reference only; no dotenv dependency is used.

- `TAIGA_BASE_URL`: Taiga origin, default `https://projects.digitaltelkom.id`
- `API_ADDR`: listen address, default `:8080`
- `CORS_ALLOWED_ORIGINS`: comma-separated allowed origins
- `COOKIE_SECURE`: `true` or `false`
- `SESSION_TTL_HOURS`: session lifetime, default `24`
