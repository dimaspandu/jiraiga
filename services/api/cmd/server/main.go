package main

import (
	"log"
	"net/http"

	"jiraiga/services-api/internal/config"
	"jiraiga/services-api/internal/httpapi"
)

func main() {
	cfg := config.Load()
	server := &http.Server{Addr: cfg.APIAddr, Handler: httpapi.New(cfg).Handler(), ReadHeaderTimeout: 5_000_000_000}
	log.Printf("Jiraiga API listening on %s", cfg.APIAddr)
	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
