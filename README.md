# Jiraiga

Jiraiga is a game-first personal work explorer for a self-hosted Taiga workspace. Taiga remains the source of truth; Jiraiga presents the user's assigned work and the people collaborating on the same User Stories inside a retained 2D Canvas world.

## Product principle

Jiraiga is not intended to mirror or download an entire Taiga project. The primary question is:

> What tasks are assigned to me, which User Stories do they belong to, and who else is working on those same User Stories?

The World is therefore loaded around the current Taiga user, not around every record in the selected project.

## User flow

```text
Gate / Connect to Taiga
          |
          v
World Selection
          |
          v
2D World
  |
  +-- My Tasks       (primary entry point for work data)
  |     |
  |     +-- Select a task
  |            |
  |            +-- Load its User Story
  |            +-- Load tasks in that User Story
  |            +-- Show the other assignees as nearby characters
  |
  +-- My Quests      (distinct User Stories derived from My Tasks)
  +-- Select Epic    (fetch only User Stories filtered by that Epic ID)
  +-- Team           (assignees in the active User Story)
  +-- Epics          (optional, explicitly opened context)
  +-- Search         (search within My Tasks)
  +-- Activity       (not yet integrated)
```

## Lazy-loading strategy

The selected project is a scope, not an instruction to download all its data.

| User action | Data requested |
|---|---|
| Enter World | No work-item collection |
| Open My Tasks | Tasks filtered by the current Taiga user (`assigned_to`) |
| Open My Quests | Derived locally from `user_story_extra_info` on My Tasks |
| Select a Task | Its User Story detail and Tasks filtered by `user_story` |
| Open Team | Reuses the active User Story's task collection |
| Open Epics | Epics collection, only on explicit request |
| Select an Epic | User Stories filtered by `epic={epicID}`; never the full project backlog |
| Search | Searches the already-loaded My Tasks collection |

The frontend follows Taiga pagination only for the filtered result set. It does not fetch all project Tasks, User Stories, Users, or Memberships as a prerequisite for the personal work view.

### Taiga relationship fields

The integration uses native Taiga fields:

- Current user: `GET /api/v1/auth/me` returns the authenticated Taiga user ID.
- My Tasks: `GET /api/v1/work/projects/{projectID}/objectives?assigned_to={userID}`.
- Task → User Story: `user_story` and `user_story_extra_info`.
- User Story detail: `GET /api/v1/work/quests/{storyID}`.
- Tasks in one User Story: `GET /api/v1/work/projects/{projectID}/objectives?user_story={storyID}`.
- Assignee: `assigned_to` and `assigned_to_extra_info`.
- User Story → Epic: `epics[]`, loaded as relationship metadata when available.
- Epic → related User Stories: `GET /api/v1/userstories?project={projectID}&epic={epicID}`. Taiga performs the Epic filter server-side; Jiraiga paginates only the filtered result set.

Taiga query filters are passed through by the Go API proxy. The exact filter behavior should be verified against the configured Taiga deployment. If the deployment does not support `assigned_to` or `user_story` filters on `/api/v1/tasks`, fix the upstream query contract rather than falling back to downloading the entire project.

## Architecture

```text
jiraiga/
├── apps/web/       # Vanilla JS ES modules, UI, Canvas 2D engine
└── services/api/   # Go API, session handling, authenticated Taiga proxy
```

- **Taiga** owns projects, tasks, User Stories, Epics, assignments, and statuses.
- **Jiraiga API** stores Taiga credentials server-side and proxies requests using the Jiraiga HttpOnly session cookie.
- **Jiraiga Web** loads only the personal task collection and the selected User Story context.
- **Canvas engine** remains the primary world renderer. NPCs are derived from real assignees on tasks in the active User Story; no placeholder people are generated.

| Taiga | Jiraiga |
|---|---|
| Project | World |
| User Story | Quest |
| Task | Objective |
| Assignee | Character |
| Epic | Region / Chapter |
| Milestone | Expedition |

## API routes used by the personal work flow

| Method | Jiraiga route | Purpose |
|---|---|---|
| GET | `/api/v1/auth/me` | Current Taiga user identity |
| GET | `/api/v1/work/projects/{id}/objectives?assigned_to={userID}` | Current user's Tasks |
| GET | `/api/v1/work/quests/{storyID}` | One User Story detail |
| GET | `/api/v1/work/projects/{id}/objectives?user_story={storyID}` | Teammates' Tasks in the same User Story |
| GET | `/api/v1/work/projects/{id}/epics` | Optional Epic exploration |
| GET | `/api/v1/work/projects/{id}/quests?epic={epicID}` | User Stories linked to one selected Epic |
| PATCH | `/api/v1/work/objectives/{taskID}` | Update Task status |
| PATCH | `/api/v1/work/quests/{storyID}` | Update User Story status |

The proxy preserves query parameters, request bodies, upstream status codes, and pagination headers. It does not reshape Taiga payloads.

## Authentication and security

1. Sign in to Taiga at `https://projects.digitaltelkom.id`.
2. On Jiraiga's Gate page, follow the connection guide shown automatically. In the logged-in Taiga tab, open Developer Tools → Console and run the script displayed in the guide.
3. Copy the printed JSON object and paste it into Jiraiga's connection field, then select **Connect to Taiga**.
4. The Go API validates and stores Taiga credentials server-side. The browser uses only the Jiraiga HttpOnly session cookie.

The connection script reads the Taiga `token` and `refresh` local-storage entries plus `window.taiga.sessionId`. If a value is `null`, confirm that the Taiga tab is logged in and run it again. Never share the output in chat, screenshots, source files, or Git repositories; paste it only into your trusted Jiraiga instance. Never store Taiga tokens or session IDs in browser storage, source files, or URLs. Do not commit `.env` files or private Taiga responses.

## Technology

- Frontend: Vanilla JavaScript, ES modules, HTML, CSS, native browser APIs
- Rendering: Existing Canvas 2D game engine
- Backend: Go standard library (`net/http`)
- Integration: Self-hosted Taiga REST API
- Package manager: pnpm

## Local development

Start the API:

```sh
cd services/api
go run ./cmd/server
```

Start the frontend in another terminal:

```sh
cd apps/web
pnpm install --frozen-lockfile
pnpm dev
```

Build and preview:

```sh
pnpm build
pnpm preview
```

Run backend checks:

```sh
cd services/api
go test ./...
go vet ./...
```

## Current scope and limitations

- Gate, World Selection, and the 2D World are implemented.
- My Tasks is the primary work-data entry point and is scoped to the current Taiga user.
- Selecting a Task loads its parent User Story and sibling Tasks only.
- Team/NPC representation is derived from actual assignees in the active User Story.
- Epic exploration is optional and lazy-loaded. Selecting an Epic requests only its related User Stories through Taiga's native `epic` filter.
- Search is intentionally scoped to the user's loaded Tasks.
- Activity feed integration remains pending confirmation of a supported endpoint.
- Server-side filtering depends on Taiga supporting `assigned_to` and `user_story` query filters on its Tasks collection. Validate this against the target instance before treating the workflow as production-ready.

## Engineering principles

Keep Taiga as the source of truth. Prefer server-side filtering and contextual detail requests over downloading project-wide collections. Preserve the existing authentication flow and Canvas engine. Avoid unnecessary dependencies, mock data, and abstractions. Update this document whenever the data-loading strategy or API contract changes.

## License

MIT. See [LICENSE](./LICENSE).


## v0.10.0 — Living World and Aether UI

- Assigned teammates now use the existing directional sprite animations and autonomously wander to reachable map tiles, with natural idle pauses.
- NPC speech bubbles periodically appear above the character and show an assigned Task that is not in a Done/Closed/Completed status. The bubble is drawn in world space, so it follows the character as they move.
- The world, sign-in gate, project selection, HUD, and work panels use an original modern sci-fi fantasy visual system: midnight navy surfaces, electric blue and cyan highlights, luminous borders, and game-style typography.
- Taiga remains the source of truth. NPC work bubbles are derived from assigned Task data; no activity or work item is fabricated.


## Docker deployment (VPS)

The repository includes a multi-stage `Dockerfile`, `docker-compose.yml`, and Nginx reverse-proxy configuration. Nginx serves the built frontend and proxies `/api/*` to the private Go API container. Only the web service publishes a host port.

### Deploy

```sh
cp .env.example .env
# Edit .env: set TAIGA_BASE_URL, WEB_PORT and production settings.
docker compose up -d --build
docker compose ps
docker compose logs -f
```

By default, Jiraiga is available on port `8088`. Put a TLS reverse proxy (for example, Caddy, Traefik, or your VPS ingress) in front of this port for production. When HTTPS is enabled, set:

```dotenv
COOKIE_SECURE=true
CORS_ALLOWED_ORIGINS=https://jiraiga.example.com
```

If TLS terminates at an external proxy, forward the original host and `X-Forwarded-Proto: https`. Do not expose port 8080 publicly; the API is only reachable on the Compose network. Keep `.env` out of version control and back up deployment configuration securely.

### NPC population by context

- Epic context aggregates real assignees from the Epic's User Stories and the Tasks belonging to those Stories.
- User Story context narrows the NPC roster to assignees on that Story and its Tasks.
- Task context retains the parent User Story's team.
- Epic task context is loaded lazily, with at most four Story task requests in flight at once and cached per Epic.
