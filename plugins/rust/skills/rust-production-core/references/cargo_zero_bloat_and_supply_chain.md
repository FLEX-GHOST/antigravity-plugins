# Cargo 1.91–1.100+ Zero-Bloat Hygiene & Supply-Chain Security

Production build layout, disk-space discipline, dependency cooldowns, and ELF hardening for Linux/macOS/Windows deployments.

## 1. Separate `build-dir` from `target-dir` (Cargo 1.91–1.100+)

Cargo's built-in cache GC (`cache.auto-clean-frequency = "1 day"`) only prunes `$CARGO_HOME` registry/git caches after 1–3 months unused — it **never** cleans workspace `target/` or intermediate `build-dir` directories.

Configure global `~/.cargo/config.toml` to isolate disposable build artifacts outside the workspace while leaving `build.target-dir` unset so final binaries stay at `<workspace>/target/release/<binary>`:

```toml
[build]
build-dir = "/var/cache/rust-build/{workspace-path-hash}"

[cache]
auto-clean-frequency = "1 day"

[registry]
# Cargo 1.100+ supply-chain cooldown: skip newly published crate versions < 3 days old
global-min-publish-age = "3 days"

[profile.dev]
debug = 0
incremental = false
split-debuginfo = "off"

[profile.dev.package."*"]
debug = false

[profile.release]
strip = true
incremental = false
```

### Critical Rules
1. **Always include `{workspace-path-hash}`** in `build.build-dir`: a flat shared directory causes cross-checkout cache collisions and nested `build.rs` Cargo lock deadlocks. (Cargo 1.100 further organizes `build-dir` by build step with consistent build-config hashing.)
2. **Exact override names:** Use `CARGO_BUILD_BUILD_DIR` or `--config 'build.build-dir=...'` (never nonexistent `CARGO_BUILD_DIR`).
3. **Never pass `--target <host-triple>` on a native host** solely for linker flags (relocates output from `target/release/` to `target/<triple>/release/`).
4. **On-demand debug symbols without persistent bloat:**
   ```bash
   cargo --config 'profile.dev.debug="line-tables-only"' build
   ```
5. **Prefer `cargo check` during iteration** so dev binaries are not repeatedly linked and emitted.

## 2. The `cargo clean` Live-Service Trap

In Cargo 1.91–1.100+, `cargo clean` and `cargo clean --release` delete **BOTH** `target-dir` (destroying `target/release/<binary>`) **AND** `build-dir`.

- **Preferred Deployment Pattern:** Install verified stripped binaries outside `target/`:
  ```bash
  install -Dm755 target/release/<binary> bin/<binary>
  ./bin/<binary> --version  # verify zero OUT_DIR runtime dependencies
  cargo clean               # safe once deployed to bin/
  ```
- **When a Live Service Executes Directly From `target/release/<binary>`:**
  - **NEVER** run `cargo clean` or `cargo clean --release`.
  - Confirm no concurrent `cargo` or `rust-analyzer` job is active, then delete **only** `/var/cache/rust-build/<hash>` (and any unused `target/debug/`).
  - Verify `ls -lh target/release/<binary>` afterwards.

## 3. Supply-Chain Security (`cargo-deny`, `cargo-audit`, `min-publish-age`)

1. **Dependency Cooldowns (Cargo 1.100+):** `[registry] global-min-publish-age = "3 days"` blocks newly published typosquats/compromised releases until community scanners inspect them.
2. **Unused Dependency Detection (Cargo 1.100+):** Enable `[lints.cargo] unused_dependencies = "warn"` (replaces `cargo-udeps` for standard targets; build all workspace targets so Cargo sees full usage).
3. **`cargo-deny` (`>= 0.20.2`):** Commit `deny.toml` and run `cargo deny check advisories bans licenses sources` in CI with `unsound = "all"` so transitive unsound advisories fail the gate.
4. **`cargo-auditable`:** Build release binaries with `cargo auditable build --release --locked` to embed compressed dependency SBOM metadata inside the binary for downstream vulnerability scanning.
5. **Always pass `--locked`** in CI, Docker builds, and deployments so `Cargo.lock` cannot silently drift.

## 4. Linux ELF Binary Hardening Verification

Rust on GNU/Linux enables PIE, Full RELRO, and inline stack probes by default (note: not GCC-style stack-smashing canary unless explicitly configured). Verify shipped binaries before release:

```bash
readelf -hW target/release/<binary> | grep Type          # Expect DYN (Position-Independent Executable)
readelf -lW target/release/<binary> | grep GNU_RELRO     # Expect GNU_RELRO segment
readelf -dW target/release/<binary> | grep BIND_NOW      # Expect BIND_NOW (Full RELRO)
file target/release/<binary>                             # Expect stripped
```
