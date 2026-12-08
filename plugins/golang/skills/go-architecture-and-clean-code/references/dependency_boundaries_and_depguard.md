# Automated Architectural Guardrails (`depguard`, `go list` & ADRs)

In Go, top-level `internal/` blocks external repos, and nested `internal/<domain>/internal/` hides a module's private internals — **but sibling packages under `internal/` can still import each other unless guarded by CI!**

## 1. Enforcing Hexagonal & Modular Boundaries with `golangci-lint v2` `depguard`

Add declarative import rules directly in `.golangci.yml` (`version: "2"`). Every violation becomes an instant compiler-like lint failure with a custom instructional error message for developers:

```yaml
version: "2"

linters:
  default: standard
  enable:
    - depguard
  settings:
    depguard:
      rules:
        # 1. Pure domain core: stdlib + kernel ONLY (no SQL, no HTTP frameworks, no sibling domains!)
        pure-domain:
          files:
            - "**/internal/orders/*.go"
            - "**/internal/billing/*.go"
            - "!$test"
          deny:
            - pkg: "database/sql"
              desc: "Domain packages must not import database/sql; isolate storage in internal/<domain>/internal/."
            - pkg: "github.com/jackc/pgx"
              desc: "Domain packages must not depend on pgx; define a consumer port interface instead."
            - pkg: "github.com/gin-gonic"
              desc: "Keep HTTP framework adapters out of domain packages."

        # 2. Prevent cross-domain direct imports (orders <-> billing)
        orders-isolation:
          files:
            - "**/internal/orders/**"
          deny:
            - pkg: "example.com/acme/internal/billing"
              desc: "Modules must not import sibling modules directly; wire via internal/app or eventbus."

        billing-isolation:
          files:
            - "**/internal/billing/**"
          deny:
            - pkg: "example.com/acme/internal/orders"
              desc: "Modules must not import sibling modules directly; wire via internal/app or eventbus."

        # 3. Platform plumbing must NEVER depend on business domains
        platform-no-domains:
          files:
            - "**/internal/platform/**"
          deny:
            - pkg: "example.com/acme/internal/orders"
              desc: "internal/platform cannot import domain packages (prevents dependency inversion leaks)."
            - pkg: "example.com/acme/internal/billing"
              desc: "internal/platform cannot import domain packages."

        # 4. Production code never imports test helpers
        no-testutil-in-prod:
          files:
            - "$all"
            - "!$test"
          deny:
            - pkg: "example.com/acme/internal/testutil"
              desc: "Production code cannot import internal/testutil."
```

## 2. Transitive Boundary Test (`go list -deps`)

Pair `depguard` with a 20-line Go test in `internal/app/boundaries_test.go` that checks **transitive** dependencies (catches indirect leaks through intermediate packages!). **CRITICAL:** Run in CI with `-count=1` so Go's test cache never hides newly introduced imports:

```go
func TestModuleBoundaries(t *testing.T) {
    forbidden := map[string][]string{
        "../orders":   {"internal/billing"},
        "../billing":  {"internal/orders"},
        "../platform/...": {"internal/orders", "internal/billing"},
    }
    for pkg, banned := range forbidden {
        out, err := exec.Command("go", "list", "-deps", pkg).Output()
        if err != nil {
            t.Fatalf("go list -deps %s: %v", pkg, err)
        }
        deps := string(out)
        for _, b := range banned {
            if strings.Contains(deps, b) {
                t.Errorf("boundary violation: %s transitively imports %s", pkg, b)
            }
        }
    }
}
```

## 3. ADRs & Principal Code Review Checklist

Store irreversible design decisions in `docs/adr/NNNN-title.md` (Status, Context, Decision, Consequences, Enforcement Guard). Every PR review verifies:
- [ ] **Package & Boundary Hygiene:** Domain noun naming, no `utils/`/`common/`/`models/`, no sibling module coupling, `depguard` green.
- [ ] **Explicit Errors & Context:** All errors handled/wrapped with `%w`, `ctx` is param 1, `defer cancel()` present, logged once at boundary.
- [ ] **Bounded Concurrency & Timeouts:** Zero fire-and-forget goroutines, bounded worker pools/`errgroup.SetLimit`, explicit HTTP/RPC/DB timeouts.
- [ ] **Security & Resources:** Parameterized SQL, `rows.Close()` + `rows.Err()`, `os.Root` for user paths, `MaxBytesReader`, `LogValuer` for secrets.
- [ ] **Verification Gate:** `go_audit.py --strict`, `go vet ./...`, `go test -race -shuffle=on -count=1 ./...`, `golangci-lint run`, `govulncheck ./...`.
