# Structured Logging (`log/slog`), OpenTelemetry & Service Health Probes

## 1. `log/slog` Production Standard

1. **No Unstructured Logging:** Use stdlib `log/slog` exclusively — never `fmt.Println`, `log.Printf`, or ad-hoc string formatting (`slog.Info(fmt.Sprintf(...))`).
2. **Inject `*slog.Logger`:** Pass `*slog.Logger` explicitly into constructors; avoid `slog.Default()` outside `main()`.
3. **Always Use `...Context` Methods & `snake_case` Keys:**
   ```go
   logger.InfoContext(ctx, "order processed",
       "order_id", order.ID,
       "duration_ms", elapsed.Milliseconds(),
   )
   ```
   Using `InfoContext`/`WarnContext`/`ErrorContext` lets a custom `slog.Handler` middleware automatically attach `request_id` and OpenTelemetry `trace_id`/`span_id` from `ctx`.
4. **JSON in Production, Multi-Sink via `slog.NewMultiHandler` (Go 1.26+):**
   ```go
   jsonHandler := slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo})
   multi := slog.NewMultiHandler(jsonHandler, auditHandler) // Go 1.26+
   logger := slog.New(multi)
   ```
5. **Log Levels Discipline:**
   - `Debug`: Developer diagnostic detail (disabled in production by default).
   - `Info`: Lifecycle events and key business transitions.
   - `Warn`: Degraded but gracefully handled conditions (retries, fallback, rate limit hit).
   - `Error`: Failures requiring operator attention (logged **once** at boundary with `"err", err`).

## 2. Automatic Secret Redaction via `slog.LogValuer`

Prevent accidental credential leaks at compile/type level by wrapping tokens, passwords, and API keys in types implementing `slog.LogValuer` and `fmt.Stringer`:

```go
type Secret string

func (Secret) LogValue() slog.Value {
    return slog.StringValue("[REDACTED]")
}

func (Secret) String() string {
    return "[REDACTED]"
}
```

## 3. RED/USE Metrics, OpenTelemetry & Probes

- **RED Metrics** for every inbound server/API: **R**ate, **E**rrors, **D**uration histograms.
- **USE Metrics** for every worker pool/queue/DB pool: **U**tilization, **S**aturation (queue depth), **E**rrors.
- **Strict Label Cardinality:** Never put unbounded identifiers (`user_id`, `email`, raw path with IDs) in metric labels — use route templates (`GET /v1/orders/{id}`).
- **Separate Liveness & Readiness Probes:**
  - `GET /healthz`: Process is alive and event loop responds (no downstream DB/Redis calls that could cause cascading restarts!).
  - `GET /readyz`: Critical dependencies (DB `PingContext`, migrations complete) are reachable and process is not shutting down.
