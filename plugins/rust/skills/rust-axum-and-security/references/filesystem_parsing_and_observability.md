# Filesystem Containment, Parsing DoS Defense & Zero-Leak Observability

## 1. Symlink-Safe Filesystem Containment (`cap-std` / `openat2`)

Never defend user-influenced file paths with `base.join(input)` (escaped by `..` or leading `/`) or `canonicalize()` followed by `File::open()` (classic TOCTOU symlink swap race), or `O_NOFOLLOW` alone (only protects the final path component, not intermediate symlink directories).

Use capability-based directory handles via `cap-std >= 4.0.3` (uses Linux `openat2` with `RESOLVE_BENEATH` / `RESOLVE_NO_SYMLINKS` and OS-native containment on macOS/Windows):

```rust
use cap_std::ambient_authority;
use cap_std::fs::Dir;
use std::path::Path;

pub fn read_contained_file(base_dir: &Path, relative_name: &str) -> std::io::Result<Vec<u8>> {
    let dir = Dir::open_ambient_dir(base_dir, ambient_authority())?;
    dir.read(relative_name)
}
```

- For archives (`tar`/`zip`), extract strictly through a `cap_std::fs::Dir`, ignore absolute paths/`..`, and enforce total uncompressed byte and entry-count caps (zip-slip & decompression bomb defense).

## 2. Parsing & Algorithmic DoS Defense

- **JSON (`serde_json`):**
  - **NEVER** call `disable_recursion_limit()` on untrusted input — retain the default 128 recursion cap.
  - Bound incoming payload bytes *before* deserialization (`http_body_util::Limited::new(body, max_bytes)` in Hyper/Axum).
  - When deserializing a single JSON value from a stream, call `deserializer.end()` to reject trailing garbage smuggling.
  - Cap deserialized `Vec`/`HashMap`/`String` lengths via custom serde visitors on untrusted payloads.
- **Regular Expressions (`regex`):**
  - Precompile static regexes once via `OnceLock<Regex>`.
  - For user-supplied patterns, cap pattern length and haystack length, and configure `RegexBuilder::new(pat).size_limit(...).dfa_size_limit(...).nest_limit(...)`. Remember: `find_iter` with overlapping captures or downstream backtracking wrappers can still become quadratic ($O(m \cdot n^2)$) if unguarded.

## 3. Zero-Leak Structured Observability (`tracing`)

1. **Never Use Bare `#[tracing::instrument]`** on handlers or services receiving tokens, cookies, passwords, PII, or large byte buffers — bare `#[instrument]` records **every** function argument!
   ```rust
   #[tracing::instrument(skip_all, fields(tenant_id = %tenant_id, request_id = %req_id))]
   pub async fn handle_webhook(
       tenant_id: TenantId,
       req_id: &str,
       secret_token: &secrecy::SecretString,
       body: bytes::Bytes,
   ) -> Result<(), ApiError> { ... }
   ```
2. **Disable Regex in Untrusted `EnvFilter`:** When parsing log filters from runtime APIs or untrusted config, call `EnvFilter::builder().with_regex(false)`.
3. **Structured Output:** Use `tracing_journald::layer()` for native systemd structured fields or `.json()` on stdout in containerized deployments. Never use `println!` / `dbg!` in production (`M-LOG-NOT-PRINT`).
4. **`WorkerGuard` Lifetime Trap:** When using `tracing_appender::non_blocking`, **ALWAYS** bind the returned `WorkerGuard` to a named variable (`let _log_guard = guard;`) kept alive until all log-producing tasks have drained in `main()`. Writing `let _ = ...` drops the guard immediately and silently discards buffered logs! Monitor `error_counter().dropped_lines()` under peak load.
