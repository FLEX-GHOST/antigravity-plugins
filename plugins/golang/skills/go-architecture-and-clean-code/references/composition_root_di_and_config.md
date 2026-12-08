# Composition Root, Explicit DI & Typed Startup Configuration

## 1. Thin `cmd/<service>/main.go` Pattern

Keep `main.go` tiny (< 25 lines) so the entire service boot and shutdown sequence is testable in Go tests via `app.Run(ctx, cfg, logger)`:

```go
package main

import (
    "context"
    "log/slog"
    "os"
    "os/signal"
    "syscall"

    "example.com/acme/internal/app"
    "example.com/acme/internal/platform/config"
)

func main() {
    logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
    cfg, err := config.Load()
    if err != nil {
        logger.Error("invalid configuration", "err", err)
        os.Exit(1)
    }

    ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
    defer stop()

    if err := app.Run(ctx, cfg, logger); err != nil {
        logger.Error("service exited with error", "err", err)
        os.Exit(1)
    }
}
```

## 2. Explicit Constructor DI (No Reflection DI Frameworks)

Avoid runtime reflection DI containers (`dig`, `fx`, global registries) unless a massive org explicitly standardizes on one — plain Go constructor wiring inside `internal/app/app.go` is compile-time checked, IDE-navigable (`Go to Definition` works instantly!), and takes < 100 lines:

```go
// internal/app/app.go — Single source of truth for the entire dependency graph
db, err := database.OpenPostgres(ctx, cfg.DatabaseURL)
if err != nil {
    return fmt.Errorf("open postgres: %w", err)
}
defer db.Close()

httpClient := httpclient.NewShared(cfg.UpstreamTimeout)
orderStore := orderstore.New(db)
billingStore := billingstore.New(db)

billingSvc := billing.NewService(billingStore, logger.With("module", "billing"))
orderSvc := orders.NewService(orderStore, httpClient, logger.With("module", "orders"))

// Cross-module bridge lives strictly here in internal/app
eventBus.SubscribeOrderCreated(func(ctx context.Context, ev orders.CreatedEvent) error {
    return billingSvc.IssueInvoice(ctx, billing.InvoiceInput{
        OrderID: ev.OrderID,
        Cents:   ev.TotalCents,
    })
})
```

## 3. Typed Startup Config With Secret Redaction

1. Parse and validate **all** env vars/flags **once** at startup into an immutable `config.Config` struct; fail fast before binding ports if any required variable is missing or out of bounds.
2. Wrap all credentials (`DatabaseURL`, `SigningSecret`, `APIKey`) in a `Secret` type implementing `slog.LogValuer` and `fmt.Stringer` returning `"[REDACTED]"` so startup config dumps can never leak secrets.
3. Never read `os.Getenv(...)` inside domain services or HTTP handlers — inject the parsed values via constructors!
4. Run multiple concurrent subsystems (public HTTP server, gRPC server, internal `127.0.0.1:6060` pprof server, outbox relay worker) under one `errgroup.WithContext(ctx)` so any fatal subsystem failure triggers clean reverse-dependency shutdown across the whole process.
