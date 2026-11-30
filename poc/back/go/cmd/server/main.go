// Command server starts the Go workflow PoC.
package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"

	"area/poc/go/internal/httpapi"
	"area/poc/go/internal/store"
	"area/poc/go/internal/workflow"
)

func main() {
	if err := run(); err != nil {
		slog.Error("fatal", "error", err)
		os.Exit(1)
	}
}

func run() error {
	port := env("PORT", "8000")
	dbPath := env("DB_PATH", "./poc.sqlite")
	maxAmount, err := envFloat("POC_MAX_AMOUNT", 1000000)
	if err != nil {
		return err
	}
	maxBody, err := envFloat("POC_MAX_BODY_BYTES", 1048576)
	if err != nil {
		return err
	}

	gin.SetMode(gin.ReleaseMode)

	st, err := store.Open(dbPath)
	if err != nil {
		return fmt.Errorf("open database: %w", err)
	}
	defer st.Close()

	wf := &workflow.Order{
		Audit: workflow.WriteAuditEvent{Store: st},
	}
	srv := &http.Server{
		Addr:              "0.0.0.0:" + port,
		Handler:           httpapi.New(wf, httpapi.Options{MaxAmount: maxAmount, MaxBodyBytes: int64(maxBody)}),
		ReadHeaderTimeout: 10 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()
	errCh := make(chan error, 1)
	go func() { errCh <- srv.ListenAndServe() }()
	slog.Info("listening", "addr", srv.Addr, "db", dbPath)

	select {
	case err := <-errCh:
		return err
	case <-ctx.Done():
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := srv.Shutdown(shutdownCtx); err != nil && !errors.Is(err, http.ErrServerClosed) {
			return err
		}
		return nil
	}
}

func env(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func envFloat(key string, def float64) (float64, error) {
	v := os.Getenv(key)
	if v == "" {
		return def, nil
	}
	f, err := strconv.ParseFloat(v, 64)
	if err != nil {
		return 0, fmt.Errorf("%s: %w", key, err)
	}
	return f, nil
}
