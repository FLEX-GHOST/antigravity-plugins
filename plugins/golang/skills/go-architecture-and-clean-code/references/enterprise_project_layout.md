# Enterprise Go Project Layout (Official Layout + Modular Monolith)

Grounded in `go.dev/doc/modules/layout` and battle-tested production architectures across Google, Uber, Grafana, Tailscale, and CockroachLabs.

## 1. Hyperscaler Server Repository Layout

```text
acme-platform/
├── go.mod
├── go.sum
├── .golangci.yml                # golangci-lint v2 with depguard boundary rules
├── Makefile                     # build, test, lint, vuln, fix
├── api/                         # OpenAPI / Protobuf contracts (`buf.yaml`)
├── migrations/                  # Numbered forward-only SQL migrations (schema-per-module)
├── docs/adr/                    # Architecture Decision Records
├── cmd/
│   ├── api-server/
│   │   └── main.go              # Thin entrypoint ONLY: calls app.Run(), handles exit code
│   └── worker/
│       └── main.go              # Independent binary reusing same internal/ domains
└── internal/
    ├── app/                     # Composition Root: config, wiring, cross-module adapters, boundary tests
    │   ├── app.go
    │   └── boundaries_test.go   # `go list -deps` CI enforcement (`-count=1`)
    ├── orders/                  # Bounded Context #1 — imports NO sibling domain!
    │   ├── order.go             # Pure domain types, validated value objects, business rules
    │   ├── service.go           # Use cases + consumer-defined Store/EventPublisher interfaces
    │   ├── http.go              # HTTP transport adapter (DTOs <-> domain)
    │   └── internal/
    │       └── postgres/        # Compiler-hidden! Even `internal/billing` CANNOT import this!
    │           └── store.go
    ├── billing/                 # Bounded Context #2 — imports NO sibling domain!
    │   ├── invoice.go
    │   ├── service.go
    │   └── internal/
    │       └── postgres/
    └── platform/                # Cross-cutting plumbing (NEVER imports any domain package!)
        ├── config/
        ├── database/
        ├── httpclient/
        ├── telemetry/
        └── eventbus/
```

## 2. Why This Layout Scales to 50+ Engineers Effortlessly

1. **Nested `internal/` Per Module Is Compiler-Enforced Privacy:** Because Go enforces `internal/` relative to the parent directory, `internal/orders/internal/postgres` can **only** be imported inside `internal/orders/...`. If an engineer in `internal/billing` attempts to shortcut directly into orders' SQL layer, `go build` fails immediately (`use of internal package ... not allowed`)!
2. **Domain-First Cohesion (High Locality of Change):** Adding a feature to orders touches files inside `internal/orders/` only — never jumping across 6 horizontal folders (`controllers/`, `services/`, `repositories/`, `models/`, `dtos/`, `mappers/`).
3. **Zero `pkg/` Cargo-Culting:** Per official `go.dev/doc/modules/layout`, server repositories should keep all application code inside `internal/`. Only export a top-level package (or extract a separate Go module) when another external repository genuinely imports it with a semver compatibility promise.
4. **Cross-Domain Translation Lives in `internal/app`:** `orders` and `billing` never import each other. Each declares narrow interfaces in its own vocabulary; `internal/app` wires the concrete adapters or in-process event-bus translations between them. When billing eventually needs independent scaling, extracting `internal/billing/` into its own microservice is mechanical rather than archaeological!
5. **Right-Size Starting Point:** For a tiny CLI or 500-line service, start with `cmd/<name>/main.go` + 1–2 flat `internal/<domain>/` packages — never pre-create 15 empty folders. Grow into the full modular layout naturally as domains emerge.
