# Clean Code, Functional Core & Idiomatic Go Package Design

Synthesizes Dave Cheney's *Practical Go*, Google/Uber Go Style Guides, and Functional Core / Imperative Shell for Go teams.

## 1. Functional Core, Imperative Shell in Go

Keep business rules **pure and deterministic** (no `database/sql`, no `net/http`, no `os`, no `time.Now()`, no `crypto/rand`); push all I/O and side effects to a thin imperative shell:

```go
// internal/pricing/pricing.go — PURE CORE (imports ZERO I/O packages!)
package pricing

import "time"

type Quote struct {
    SubtotalCents int64
    DiscountCents int64
    TotalCents    int64
}

// Calculate is 100% deterministic: time `now` is passed in, never fetched via time.Now().
func Calculate(lines []LineItem, coupon *Coupon, now time.Time) (Quote, error) {
    if len(lines) == 0 {
        return Quote{}, ErrEmptyCart
    }
    var sub int64
    for _, l := range lines {
        sub += l.UnitCents * int64(l.Qty)
    }
    if coupon == nil {
        return Quote{SubtotalCents: sub, TotalCents: sub}, nil
    }
    if now.After(coupon.ExpiresAt) {
        return Quote{}, ErrCouponExpired
    }
    disc := min(sub, coupon.DiscountCents)
    return Quote{SubtotalCents: sub, DiscountCents: disc, TotalCents: sub - disc}, nil
}
```

- **Audit Trail in the `import` Block:** A reviewer immediately sees if someone sneaks `database/sql` or `net/http` into a pure core package (and `depguard` blocks it automatically in CI!).
- **Zero-Mock Unit Testing:** Testing 30 pricing edge cases takes 2 milliseconds with plain table-driven tests — no mock frameworks, no Docker, no flaky clocks.

## 2. Package Naming & Anti-Stuttering Rules

- **Banned Generic Package Names:** **NEVER** name a package `util`, `utils`, `helper`, `helpers`, `common`, `shared`, `base`, `models`, `types`, `data`, `manager`, or `service`. Every package must be a single, lowercase **domain noun** describing what it *provides* (`billing`, `orders`, `auth`, `retry`, `ratelimit`).
- **Avoid Stuttering (`package.Symbol` Reads Like English):**
  - Good: `billing.Invoice`, `billing.NewCalculator(...)`, `orders.ErrNotFound`, `http.Server`.
  - Bad: `billing.BillingInvoice`, `orders.OrderService`, `util.StringHelper`.
- **Fewer, Larger Cohesive Packages:** Go's visibility boundary is the package (`Exported` vs `unexported`). Splitting one cohesive domain into 8 micro-packages forces exporting internal details that should stay private. Notice stdlib `net/http` puts `client.go`, `server.go`, and `transport.go` inside **one** `http` package!
- **A Little Duplication Beats the Wrong Abstraction:** Copying a 6-line helper between two unrelated domains is far healthier than creating a `shared/utils` package that couples them forever.

## 3. Parse Don't Validate, Guard Clauses & Readability

1. **Parse at the Boundary:** Construct validated value types (`Email`, `Money`, `TenantID`) once at HTTP/gRPC decode time; pass validated types inward so inner logic never repeats defensive checks.
2. **Left-Aligned Happy Path (Max Nesting <= 3):** Handle errors and edge cases first with early `return` — avoid `if err == nil { ... } else { ... }`.
3. **Keep Functions & Files Scoped:** Aim for cohesive files (~150–350 lines) and focused functions (~20–50 lines) with clear names. Use `// FuncName ...` doc comments on every exported symbol and explain *why* (invariants, concurrency guarantees), never *what*.
4. **Never Store `context.Context` in Structs & Never Hide Dependencies in `context.Value`:** Pass `ctx` explicitly as parameter 1; reserve `context.Value` strictly for request-scoped cross-cutting metadata (trace ID, request ID, authenticated principal) with unexported typed keys.
