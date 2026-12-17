# Jiraiga

Jiraiga is a project management experience that integrates with a self-hosted [Taiga](https://taiga.io/) instance and adds an optional 2D RPG-inspired world for visualizing projects, team members, and work progress.

The goal is to make project work easier to understand and more engaging without replacing the conventional project management workflows teams rely on.

## Project Structure

```text
jiraiga/
├── apps/
│   └── web/          # Web application and 2D game experience
├── docs/             # Project documentation
├── services/
│   └── api/          # Go API and Taiga integration
├── LICENSE
└── README.md
```

## Architecture

Jiraiga is organized into three main parts:

- **Taiga** is the source of truth for project management data, including projects, milestones, user stories, tasks, users, and task status.
- **Jiraiga API** provides the application backend, manages Jiraiga sessions, and communicates with the configured Taiga instance.
- **Jiraiga Web** provides the project management interface and the 2D game experience.

The game experience is an additional way to visualize work. It does not replace the standard project management interface.

## Taiga-to-Jiraiga Mapping

| Taiga | Jiraiga concept |
|---|---|
| Project | World |
| Milestone / Sprint | Chapter / Expedition |
| User Story | Quest |
| Task | Objective |
| User | Character |
| Task status | Quest state |
| Assigned to | Character assignment |
| Task history | Activity log |

These concepts describe the intended product experience. The degree of synchronization depends on the implementation of each feature.

## Technology

The current implementation uses:

- **Frontend:** Vanilla JavaScript with ES modules, HTML, and CSS
- **Frontend development server:** Vite
- **Backend:** Go using the standard library where practical
- **Project management integration:** Taiga REST API
- **Game rendering:** Canvas 2D

The project aims to keep the architecture lightweight and avoid unnecessary runtime dependencies.

## Development

### Requirements

- Go version compatible with the `go.mod` in `services/api`
- Node.js version compatible with the `package.json` in `apps/web`
- A reachable self-hosted Taiga instance and an account with appropriate access

### Run the API

```bash
cd services/api
go run ./cmd/server
```

Use the configuration documented in `services/api` and its environment example, if present. Do not commit real access tokens, refresh tokens, session IDs, passwords, or other credentials.

### Run the web application

```bash
cd apps/web
npm install
npm run dev
```

Vite prints the local development URL after startup.

If the API is not running at its default address, configure the frontend API base URL using the environment variable supported by `apps/web` (currently `VITE_API_BASE_URL`).

The API must allow the web application's local origin through its CORS configuration. Credentialed requests must be allowed because Jiraiga uses an HttpOnly session cookie.

## Authentication and Credentials

Jiraiga currently connects to an already authenticated Taiga session. The user supplies the required Taiga session credentials through the Jiraiga connection flow.

- Keep Taiga access tokens, refresh tokens, and session identifiers on the server.
- Do not put credentials in frontend source code, URLs, local storage, or committed configuration files.
- Do not paste live credentials into issues, pull requests, logs, or chat messages.
- Use environment-specific configuration and rotate any credential that may have been exposed.

The exact connection payload and supported authentication behavior are defined by the API implementation.

## Current Development Status

Jiraiga is under active development. The current focus is establishing a reliable connection to self-hosted Taiga, retrieving project data, and building the application workflows around that data.

Planned areas include:

- Project and sprint browsing
- User story and task management
- Assignment, status, and deadline workflows
- Activity history and work session tracking
- Synchronization between project data and the 2D world

Features listed as planned should not be considered complete until implemented and tested.

## Contributing

Contributions, bug reports, and suggestions are welcome. For substantial changes, open an issue first to discuss the proposed approach.

When submitting changes:

1. Keep changes focused and explain their purpose.
2. Avoid introducing dependencies without a clear need.
3. Never include credentials or private instance data.
4. Update documentation when behavior or configuration changes.

## License

Jiraiga is licensed under the MIT License. See [LICENSE](./LICENSE).
