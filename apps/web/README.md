# Jiraiga Web v0.6.0

Jiraiga is a game-first interface for a self-hosted Taiga workspace. The application flow is intentionally sequential:

1. **Gate** — connect an existing Taiga browser session using its access token, refresh token, and session ID.
2. **World Selection** — choose one of the user's accessible Taiga projects.
3. **2D World** — explore the project through the existing Canvas 2D game engine and contextual work panels.

The frontend is built with vanilla JavaScript, native ES modules, HTML, CSS, and browser APIs. It has no runtime or build dependencies.

## Requirements

- Node.js 20.19+ or 22.12+
- pnpm 10+
- Jiraiga Go API running and configured to reach the Taiga instance

## Run locally

Start the Go API separately (see the API service README), then:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:5173`.

Build and preview:

```sh
pnpm build
pnpm preview
```

The build copies the static application into `dist/`. It deliberately keeps native ES modules and does not bundle or transpile the game engine.

## API configuration

The default API origin is `http://localhost:8080`.

For another deployment, change the `jiraiga-api-base` meta tag in `index.html`:

```html
<meta name="jiraiga-api-base" content="https://jiraiga-api.example.com" />
```

The API must allow the frontend origin through `CORS_ALLOWED_ORIGINS` and credentialed requests because the browser uses the Jiraiga HttpOnly session cookie.

## Authentication and session handling

The frontend uses the existing API contract without handling Taiga tokens after connection:

- `POST /api/v1/auth/connect`
- `GET /api/v1/auth/me`
- `GET /api/v1/taiga/status`
- `POST /api/v1/auth/refresh`
- `DELETE /api/v1/auth`

All requests use `credentials: "include"`. Access tokens, refresh tokens, session IDs, and Jiraiga session identifiers are never written to local storage, session storage, cookies readable by JavaScript, or URL parameters.

When the app is reopened, it checks the Jiraiga session and Taiga status. If Taiga reports an invalid access token, the frontend asks the existing API refresh endpoint to refresh it and checks again. If the session cannot be restored, the Gate is shown.

## Taiga work data

The Go API exposes a generic authenticated Taiga proxy at `/api/v1/taiga/*`. The frontend uses the standard Taiga resources through that existing proxy:

| Jiraiga panel | Taiga resource | Request |
|---|---|---|
| Epics | Epics | `GET /api/v1/taiga/epics?project={id}` |
| Stories | User Stories | `GET /api/v1/taiga/userstories?project={id}` |
| Search | Epics, User Stories, Tasks | Loads the three project resources and filters client-side |
| Characters | Users | `GET /api/v1/taiga/users?project={id}`, filtered to users referenced by loaded assignees |
| Quest Log | Tasks | `GET /api/v1/taiga/tasks?project={id}` |
| Activity | Not confirmed | The current backend has no dedicated activity-feed endpoint documented |

The proxy route exists in the supplied Go backend. The upstream Taiga resource requests still require validation against the deployed Taiga instance and its permissions. If a resource is unavailable, the corresponding panel displays the API error rather than inventing data.

The Character panel only displays Taiga users referenced by actual story or task assignee IDs. The controllable world sprite is the existing generic player sprite; it is not presented as a real team member. Dynamic member sprites and richer region changes remain prepared for a later iteration.

## Game engine

The existing engine is retained under `src/engine/`, including:

- Canvas 2D renderer and game loop
- Scene and scene manager
- Game objects, components, and systems
- Camera, input manager, and event bus
- Asset manager, sprite, and animator
- Tilemap renderer, tilemap, and pathfinder
- Existing Greenhill environment and character assets

The project world name is passed into the existing scene. The current environment is still the retained Greenhill prototype map; it is not yet generated from Taiga project metadata.

Controls: **WASD / arrow keys** to move, and **click** to walk to a reachable tile. Use the HUD to open contextual panels. Press **Escape** to close an open panel.

## Project structure

```text
web/
├── index.html
├── package.json
├── pnpm-lock.yaml
├── scripts/
│   ├── build.js
│   └── server.js
├── public/
│   └── assets/
└── src/
    ├── config/
    ├── controllers/
    ├── engine/
    ├── game/
    ├── scenes/
    ├── services/
    ├── utils/
    ├── views/
    └── styles.css
```

## Notes

- No mock Taiga work items are included.
- No credentials or backend environment files belong in this frontend package.
- The API stores sessions in memory in the supplied backend. Restarting that API process invalidates existing Jiraiga sessions.
- For production HTTPS deployments, configure `COOKIE_SECURE=true` in the backend.
