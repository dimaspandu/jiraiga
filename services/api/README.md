# Jiraiga Services API v0.5.2

Go standard-library API service that keeps Taiga credentials on the server and proxies Taiga API requests for the Jiraiga frontend.

## Requirements

- Go 1.23 or newer
- Network access to the self-hosted Taiga instance

## Internal structure

- `cmd/server` configures and starts the HTTP server.
- `internal/httpapi` adapts HTTP requests and responses to application operations.
- `internal/application` coordinates session and proxy use cases through session-store, Taiga-authentication, and Taiga-request interfaces.
- `internal/session` owns session data and the in-memory session repository.
- `internal/taiga` implements the Taiga HTTP client.

The service uses these boundaries where they make the code easier to test and maintain; it does not create a separate domain layer for simple proxy behavior.

## Run locally

```sh
# Optional: export the values you want to override.
export TAIGA_BASE_URL=https://projects.digitaltelkom.id
export API_ADDR=:8080
export CORS_ALLOWED_ORIGINS=http://localhost:5173
go run ./cmd/server
```

The service does not parse `.env` files; `.env.example` documents the supported environment variables. For Docker deployments, use the root `.env.example` instead.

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
| ANY | `/api/v1/taiga/*` | Backward-compatible proxy for any Taiga API path |
| GET/POST | `/api/v1/work/projects/{projectID}/{resource}` | Project-scoped work collections |
| GET/PUT/PATCH/DELETE | `/api/v1/work/{resource}/{id}` | Work item detail and mutations |

The proxy forwards `Authorization: Bearer <access token>` and `x-session-id`. It preserves query strings and request bodies. The browser cannot choose the upstream host. Upstream response status codes and selected useful headers (including pagination count, ETag, and Last-Modified) are preserved.

## Jiraiga work API

The `/api/v1/work/*` routes provide stable frontend vocabulary while mapping to Taiga's native REST resources. They do not reshape request or response JSON, so Taiga remains the source of truth and the frontend can use the native fields.

Project-scoped collection routes automatically add the `project` query parameter when it is not already supplied:

| Jiraiga route | Taiga resource |
|---|---|
| `/api/v1/work/projects/{id}/epics` | `/api/v1/epics?project={id}` |
| `/api/v1/work/projects/{id}/quests` | `/api/v1/userstories?project={id}` |
| `/api/v1/work/projects/{id}/user-stories` | `/api/v1/userstories?project={id}` |
| `/api/v1/work/projects/{id}/objectives` | `/api/v1/tasks?project={id}` |
| `/api/v1/work/projects/{id}/tasks` | `/api/v1/tasks?project={id}` |
| `/api/v1/work/projects/{id}/members` | `/api/v1/memberships?project={id}` |
| `/api/v1/work/projects/{id}/users` | `/api/v1/users?project={id}` |
| `/api/v1/work/projects/{id}/milestones` | `/api/v1/milestones?project={id}` |
| `/api/v1/work/projects/{id}/quest-statuses` | `/api/v1/userstory-statuses?project={id}` |
| `/api/v1/work/projects/{id}/objective-statuses` | `/api/v1/task-statuses?project={id}` |

Detail routes use `/api/v1/work/{resource}/{id}`. The detail-route parser expects the resource and ID as the final two path segments. , where `quests` and `user-stories` map to `userstories`, and `objectives` maps to `tasks`. Supported resource names also include `epics`, `members`, `users`, `milestones`, `quest-statuses`, `objective-statuses`, `priorities`, and `severities`.

All collection query parameters are forwarded to Taiga unchanged. This is used by the personal-work flow:

```text
GET /api/v1/work/projects/{id}/objectives?assigned_to={userID}
GET /api/v1/work/projects/{id}/objectives?user_story={storyID}
```

The first request scopes the Task list to the authenticated Taiga user. The second scopes the team view to Tasks in one selected User Story. The API proxy does not download, aggregate, or filter the full project collection itself; Taiga performs the filtering. Confirm that the target Taiga deployment supports these native Task filters.

All collection and detail routes pass through the HTTP method and JSON body. For example, use `POST` on a project-scoped collection to create an item, and `PATCH` or `PUT` on its detail route to update it. Use `DELETE` on a detail route to delete it. The API validates path identifiers and does not accept arbitrary upstream hosts. The generic `/api/v1/taiga/*` proxy remains available for Taiga resources not yet represented by the Jiraiga work vocabulary.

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


## v0.10.0 frontend presentation note

The frontend's NPC movement and task speech bubbles are client-side presentation. They do not introduce new API routes or mutate Taiga records. Bubble content is derived from the selected User Story's Task assignments and status metadata.


## Docker

The repository root provides a multi-stage Docker build. The Go API runs as an unprivileged user in a small Alpine runtime image. In Compose, it is private to the internal network; Nginx serves the frontend and proxies `/api/` to it. See the root `DEPLOYMENT.md`.
