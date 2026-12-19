package main

import (
	"log"
	"net/http"
	"time"

	"jiraiga/services-api/internal/application"
	"jiraiga/services-api/internal/config"
	"jiraiga/services-api/internal/httpapi"
	"jiraiga/services-api/internal/session"
	"jiraiga/services-api/internal/taiga"
)

func main() {
	cfg := config.Load()
	sessionStore := session.NewStore()
	taigaClient := taiga.NewClient(cfg.TaigaBaseURL)
	sessionService := application.NewSessionService(sessionStore, taigaClient, cfg.SessionTTL)
	proxyService := application.NewProxyService(taigaClient, sessionService)
	server := &http.Server{
		Addr:              cfg.APIAddr,
		Handler:           httpapi.New(cfg, sessionService, proxyService).Handler(),
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("Jiraiga API listening on %s", cfg.APIAddr)
	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
