# Idiomatic Go: Error Handling, Interfaces & Clean Design

Synthesizes the official Effective Go, Google Go Style Guide, and Uber Go Style Guide for Go 1.24–1.27+.

## 1. Error Handling Discipline

1. **Always Handle Errors:** Never assign an error to `_` without a brief justification comment (e.g., best-effort response write after client disconnect). Always check `Close()` errors on writable files and network writers (`defer func() { err = errors.Join(err, f.Close()) }()`).
2. **Wrap With `%w` and Contextual Verbs:**
   - Good: `return fmt.Errorf("load tenant %d: %w", tenantID, err)`
   - Bad: `return fmt.Errorf("failed to load tenant: %v", err)` (breaks `errors.Is`/`As` chain!) or redundant `"error: failed to..."`.
   - Start error strings lowercase with no trailing punctuation.
3. **Inspect Programmatically:**
   - Check sentinel values with `errors.Is(err, ErrNotFound)` (never `err == ErrNotFound`, which breaks when wrapped).
   - Extract typed domain errors with `errors.AsType[*RateLimitError](err)` (Go 1.26+) or `errors.As(err, &target)` (never raw type assertions `err.(*RateLimitError)`).
4. **Handle Once:** Either log the error at the boundary (HTTP handler / top-level worker) OR return it wrapped to the caller — **never both** (log-and-return duplicates alerts across every stack frame).
5. **Preserve Boundary Abstraction:** Map storage-layer errors (e.g., `pgx.ErrNoRows`, `sql.ErrNoRows`) into domain sentinel errors (`ErrNotFound`) inside the repository package so callers never depend on database driver internals.
6. **Panic Is Not an Error Path:** Never `panic()` for recoverable runtime failures (network drops, bad JSON, missing records). Reserve `panic()` strictly for startup wiring bugs (`MustCompile` on static regexes) or unreachable invariant breaches.

## 2. Interfaces & Dependency Injection

- **Accept Interfaces, Return Concrete Structs:** Define small (1–3 method) interfaces at the **consumer** package where they are used — not alongside the implementation.
- **Avoid Interface Pollution:** Do not create an interface when only one concrete implementation exists and no test seam is needed.
- **Compile-Time Satisfaction Check:** Verify concrete implementations satisfy critical interfaces at compile time:
  ```go
  var _ io.Closer = (*Store)(nil)
  ```
- **Explicit Constructors, Zero Global Mutable State:** Inject `*slog.Logger`, `*http.Client`, clock, and repositories via `NewService(deps...)`. Avoid package-level mutable `var` singletons and side-effecting `init()` functions.
- **Functional Options for Complex Configs:** When a constructor has > 3 optional knobs, pass a clear `Config` struct with defaults or functional options (`WithTimeout(d time.Duration)`).

## 3. Data Structures, Slices & Safety Idioms

- **Prefer `nil` Empty Slices:** Declare `var items []Item` rather than `items := []Item{}` unless JSON v1 `[]` encoding is explicitly required (and note `encoding/json/v2` marshals nil slices as `[]` by default!).
- **Copy Slices & Maps at Boundaries:** Incoming slices/maps passed into a struct constructor or returned from an internal cache share backing memory — `slices.Clone` / `maps.Clone` at package boundaries to prevent aliasing races.
- **Avoid `else` After Early Return:** Keep the happy path left-aligned with minimal nesting depth.
- **Typed Enum Constants with `iota`:** Start non-zeroable enums at `iota + 1` (leaving `0` as `Unknown` / invalid) so zero-initialized structs never silently mean a valid production mode (e.g., `RoleAdmin`).
- **Avoid `any` / Reflection Where Generics Fit:** Use type parameters or `errors.AsType[T]` instead of runtime `reflect` / unchecked `.(T)` assertions (always use comma-ok `v, ok := x.(T)`).
