# Jiraiga Web v0.10.4

Game-first personal work explorer for a self-hosted Taiga workspace. The frontend uses Vanilla JavaScript ES modules and the existing Canvas 2D engine.

## Primary workflow

Jiraiga starts from the current user's work, not from the full project backlog:

1. Open **My Tasks** to request Tasks assigned to the authenticated Taiga user.
2. Select a Task to load its parent User Story.
3. Load only Tasks belonging to that User Story.
4. Build the nearby character roster from the actual assignees on those sibling Tasks.
5. Open **Epics** only when Epic context is explicitly needed. Selecting one Epic loads its User Stories with Taiga's `epic={epicID}` server-side filter.

**My Quests** is derived from the User Story metadata attached to the user's Tasks. Search is scoped to the loaded personal task list.

## Requirements

- Node.js 20.19 or newer
- pnpm 10+
- Jiraiga Go API running and configured to reach Taiga

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Build and preview:

```sh
pnpm build
pnpm preview
```

## API configuration and authentication

The frontend uses a same-origin relative `/api` base by default. During local development, the lightweight Node server proxies `/api/*` to `API_PROXY_TARGET` (default `http://127.0.0.1:8080`). In Docker production, the web Nginx container proxies `/api/*` to the `api:8080` service. This keeps the browser away from hardcoded localhost API URLs in both environments. The Go API must allow the frontend origin and credentialed requests. The browser uses `credentials: "include"` with the Jiraiga HttpOnly session cookie. Taiga access tokens, refresh tokens, and session IDs remain server-side after connection.

On the Gate page, Jiraiga automatically displays a connection guide. Sign in to the configured Taiga instance in another tab, run the guide's script in Developer Tools → Console, copy the printed JSON, and paste it into the connection field. Jiraiga validates `access_token`, `refresh_token`, and `session_id` before calling the existing `/api/v1/auth/connect` endpoint. The guide can be reopened from the Gate page at any time. Treat the JSON as a secret and never share or commit it.

## Frontend structure

- `src/controllers` coordinates application navigation, user actions, and the game lifecycle.
- `src/services` contains API adapters, work requests, workspace data caching, and work-data derivation.
- `src/views` renders the connection, project selection, and world UI. World panels are separated by view responsibility.
- `src/engine` contains reusable Canvas engine systems; `src/game` and `src/scenes` contain Jiraiga gameplay behavior.
- `test` contains Node's built-in test-runner suites for API requests, work data, and engine primitives.

The frontend keeps these boundaries lightweight and uses native ES modules without a framework or runtime dependency bundle.

## Personal work API requests

| Jiraiga request | Purpose |
|---|---|
| `GET /api/v1/auth/me` | Resolve the current Taiga user ID |
| `GET /api/v1/work/projects/{id}/objectives?assigned_to={userID}` | Load only the current user's Tasks |
| `GET /api/v1/work/quests/{storyID}` | Load one parent User Story |
| `GET /api/v1/work/projects/{id}/objectives?user_story={storyID}` | Load the team Tasks for one User Story |
| `GET /api/v1/work/projects/{id}/epics` | Optional Epic panel |
| `GET /api/v1/work/projects/{id}/quests?epic={epicID}` | Only User Stories linked to the selected Epic |

The backend work proxy preserves query strings, so Taiga's `assigned_to` and `user_story` filters are passed through without introducing a new API contract.

## Lazy loading and caching

- Entering a World does not fetch Epics, User Stories, Tasks, Users, or Memberships.
- Opening My Tasks fetches only Tasks filtered by `assigned_to`.
- Opening My Quests derives distinct stories from `user_story_extra_info` on those Tasks.
- Selecting a Task fetches its User Story detail and the Tasks filtered by `user_story`.
- The selected User Story context is cached for navigation and Team/NPC display.
- Epics are fetched only when the Epics panel is opened.
- Selecting an Epic fetches only its related User Stories with Taiga's native `epic` query filter; no full-project User Story fetch occurs.
- Search works against the already-loaded My Tasks collection.
- Switching Worlds clears World-scoped work data and caches.

Pagination is followed only for the filtered collection. A large project backlog should therefore not cause project-wide Task pagination during the personal work flow.

## Taiga fields

- Task assignee: `assigned_to`, `assigned_to_extra_info`
- Task parent Story: `user_story`, `user_story_extra_info`
- Story Epic relationships: `epics[]`
- Task and Story status labels: `status_extra_info`

If the Taiga deployment does not honor `assigned_to` or `user_story` filters on `/api/v1/tasks`, fix or confirm the upstream query behavior. Do not silently fall back to downloading the entire project.

## Game controls

- **WASD / Arrow keys:** Move
- **Mouse click:** Walk to a reachable location
- **Escape:** Close the active panel
- **Drag panel:** Hold and drag any empty area of a panel header; the close button remains independently clickable.

The existing engine, scene system, renderer, tilemap, pathfinder, and assets are retained.

## Validation

```sh
# Frontend
pnpm test
pnpm build

# Backend
cd ../../services/api
go test ./...
go vet ./...
```

A local build does not replace an end-to-end check against the configured Taiga instance. Verify that the filtered Tasks request returns only records assigned to the current user and that the `user_story` filter returns only sibling Tasks for the selected Story.

## Security

Never commit `.env` files, access tokens, refresh tokens, session IDs, or private Taiga payloads.


## Living NPCs and visual theme (v0.10.0)

- Teammate NPCs use the existing sprite atlas and directional walk animations.
- Each NPC periodically chooses a reachable tile, walks there, and pauses before deciding whether to move again.
- A small in-world speech bubble appears intermittently above the NPC and follows its world position. It cycles through assigned Tasks whose Taiga status is not marked closed or Done/Completed.
- NPC movement is presentation-only. Assignment and task status continue to come from Taiga.
- The UI theme is an original modern sci-fi fantasy treatment with midnight/navy panels, electric-blue/cyan highlights, subtle neon edges, and compact game HUD typography.


## Character assets (v0.10.4)

- The player character uses the approved Arga master at `public/assets/hero.png`.
- Assignee NPCs use the eight appearances in `public/assets/characters/v02/hero-1.png` through `hero-8.png`.
- All active sheets are 140 × 175 px PNG RGBA images with a 4 × 5 grid of 35 × 35 px frames.
- Direction rows are down, left, right, and up; the fifth row is the sitting animation.
- NPC appearance assignment is deterministic by Taiga assignee ID, independent of roster ordering.
- Character art is rendered with smoothing disabled to preserve pixel edges.


## v0.10.6 — Character Ground Alignment

- Sprite frames now measure their visible alpha bounds and compensate for transparent bottom padding per frame.
- The visible shoe pixels are aligned to the world ground baseline, keeping the ground shadow directly beneath the character during idle, walking, and sitting frames.
- This preserves the 35×35 sprite layout and the existing 16×24 logical movement hitbox; pathfinding and API behavior are unchanged.
