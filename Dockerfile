# syntax=docker/dockerfile:1

FROM node:22-alpine AS web-build
WORKDIR /app
COPY apps/web/package.json apps/web/pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY apps/web/ ./
RUN pnpm build

FROM golang:1.23-alpine AS api-build
WORKDIR /src
COPY services/api/go.mod ./
RUN go mod download
COPY services/api/ ./
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/jiraiga-api ./cmd/server

FROM nginx:1.27-alpine AS web
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web-build /app/dist/ /usr/share/nginx/html/
EXPOSE 80

FROM alpine:3.21 AS api
RUN addgroup -S jiraiga && adduser -S -G jiraiga jiraiga \
    && apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=api-build /out/jiraiga-api /usr/local/bin/jiraiga-api
USER jiraiga
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/jiraiga-api"]
