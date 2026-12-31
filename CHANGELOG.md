# Changelog

## [1.0.0] - 2026-12-31

### Added
- Initial project initialization of Jiraiga, a game-first personal work explorer for a self-hosted Taiga workspace.
- Frontend (Vanilla JS, Canvas 2D engine) in `apps/web`.
- Backend (Go standard library API, session handling, Taiga proxy) in `services/api`.
- Docker deployment setup with multi-stage `Dockerfile`, `docker-compose.yml`, and Nginx reverse proxy.
- Configuration files: root `.env.example` for Compose deployment and `services/api/.env.example` for local development.
- Gate/connect flow, world selection, 2D world, My Tasks, My Quests, team/NPC representation, and epic exploration.
