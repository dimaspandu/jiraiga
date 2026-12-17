# Jiraiga Docker deployment

## 1. Prepare configuration

```sh
cp .env.example .env
```

Set the Taiga URL and host port. For a production HTTPS deployment, set `COOKIE_SECURE=true` and set `CORS_ALLOWED_ORIGINS` to the public Jiraiga origin.

## 2. Build and start

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f
```

The web container publishes `${WEB_PORT:-8088}`. Nginx serves the static frontend and proxies `/api/` to the Go API container. The API port is not published on the host.

## 3. HTTPS

Terminate TLS using the VPS ingress/reverse proxy and forward requests to the web port. Preserve the `Host` header and set `X-Forwarded-Proto: https`. Enable secure cookies in `.env`:

```dotenv
COOKIE_SECURE=true
CORS_ALLOWED_ORIGINS=https://jiraiga.example.com
```

Restart after changes:

```sh
docker compose up -d
```

## 4. Operations

```sh
docker compose logs -f web api
docker compose restart
docker compose down
docker compose up -d --build
```

Do not commit `.env`. Taiga credentials are kept server-side by the API process; this current API session store is in-memory, so active Jiraiga sessions are lost when the API container restarts. Users can reconnect to Taiga afterward.
