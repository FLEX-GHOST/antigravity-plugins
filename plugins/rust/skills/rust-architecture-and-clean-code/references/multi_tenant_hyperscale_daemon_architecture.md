# Multi-Tenant Hyperscale Daemon Architecture in Rust (`1.101` / Tokio `1.55` / Axum `0.8.9`)

Production blueprint for single-binary, multi-tenant Rust daemons hosting **thousands to 100,000+ registered tenants on disk** with **sub-5 ms cold-start**, **ultra-low RSS under all-active simultaneous bursts**, **zero cross-tenant leakage**, and **self-healing operations**.

---

## 1. Registered Tenants vs. Bounded Active Working Set (Lease-Pinned LRU)

Never claim or design around keeping `100,000` simultaneously open SQLite connections or sockets inside one process. Separate:
- **Registered Tenants on Disk (`100K+`):** Compact keyset-hydrated route entries (`500` rows/page) + AEAD-encrypted credentials. Inactive tenants hold **0 open DB handles** and **0 heap caches**.
- **Bounded Active Working Set in RAM:** Dynamically sized from `/proc/meminfo` (`MemAvailable`) and `/proc/self/limits` (`Max open files` / `RLIMIT_NOFILE`):
  ```text
  ram_cap = (MemAvailable_KiB * 3 / 4) / est_kib_per_hot_tenant
  fd_cap  = (RLIMIT_NOFILE - 512) / fds_per_tenant
  hot_budget = ram_cap.min(fd_cap).max(16)
  ```
- **Single-Flight Hydration + Lease-Pinned Eviction:**
  - Serialize concurrent cold-loads for the same `tenant_id` behind a per-tenant `Arc<tokio::sync::Mutex<()>>` (`TENANT_LOAD_LOCKS`) with double-checked lookup so 50 concurrent webhooks hydrate the tenant **exactly once**.
  - Hand callers `Arc<TenantContext>` leases; LRU eviction checks `last_activity >= 60s`, skips tenants with active long-lived streams/sessions, acquires `try_lock()` on the load lock, re-checks `last_activity >= 5s`, removes from the active map, and runs teardown (`clear_all_caches` → `PRAGMA wal_checkpoint(TRUNCATE)` → `PRAGMA shrink_memory`).

---

## 2. Lean Active Spine: `CompactMap` + `OnceLock` vs `DashMap::new()`

`DashMap::new()` allocates `num_cpus * 4` cache-aligned shard buckets (e.g., 32–64 `HashMap + RwLock` pairs) **per map instance**. Embedding 10 `DashMap`s inside each `TenantContext` wastes hundreds of megabytes of empty shard arrays across thousands of active tenants!

```rust
use ahash::AHashMap;
use std::sync::{Arc, OnceLock, RwLock};
use std::time::Instant;

/// Zero-shard-overhead per-tenant map; shrinks cleanly back to capacity == 0 when empty.
pub type CompactMap<K, V> = RwLock<AHashMap<K, V>>;

/// Unified positive + confirmed-negative TTL entry (never duplicate keys in parallel maps,
/// and NEVER cache transient network/DB errors as `None`!).
pub type TtlEntry<V> = (Option<Arc<V>>, Instant);

pub struct TenantContext {
    pub tenant_id: Arc<str>,
    pub shared_static: Arc<SharedImmutableConfig>, // Zero per-tenant duplication!
    pub hot_settings: CompactMap<String, TtlEntry<String>>,
    /// Zero heap bytes allocated until first actual use:
    pub optional_wizard_state: OnceLock<CompactMap<i64, PendingAction>>,
    pub db_dirty: std::sync::atomic::AtomicBool,
}
```
- **Process-Global Maps Only:** Use `DashMap::with_hasher_and_shard_amount(ahash::RandomState::new(), 8)` (explicit small power-of-2 shard count) + periodic `shrink_if_bloated` when `cap > floor && len * 8 < cap`.
- **Single Shared HTTP Client (`reqwest 0.13.5`):** Instantiate **ONE** `OnceLock<reqwest::Client>` across the entire process with explicit `connect_timeout`, `timeout`, `pool_max_idle_per_host(256)`, and `pool_idle_timeout(Duration::from_secs(50))` (strictly `< 60–75s` nginx/ALB upstream keepalive to eliminate `IncompleteMessage` stale-socket races!).

---

## 3. Safe `tokio::task_local!` Scope Propagation (With Security Boundary)

```rust
use std::sync::Arc;

tokio::task_local! {
    pub static TENANT_SCOPE: Arc<str>;
}

/// ALWAYS read via `.try_with()` in shared library helpers — `.with()` panics outside scope!
pub fn current_tenant_scope() -> Option<Arc<str>> {
    TENANT_SCOPE.try_with(Arc::clone).ok()
}

/// CRITICAL: `tokio::spawn` does NOT inherit `task_local!` values!
/// Always wrap background spawns with `spawn_scoped` so caches never collide on `__unscoped__`.
pub fn spawn_scoped<F>(fut: F) -> tokio::task::JoinHandle<F::Output>
where
    F: std::future::Future + Send + 'static,
    F::Output: Send + 'static,
{
    match current_tenant_scope() {
        Some(scope) => tokio::spawn(TENANT_SCOPE.scope(scope, fut)),
        None => tokio::spawn(fut),
    }
}
```
- **Security Caveat:** `task_local!` guards against accidental tenant state mix-ups in shared helpers; it is **not** a memory-isolation boundary against arbitrary in-process code. Always pass explicit tenant capabilities (`tenant_db`, `WHERE tenant_id = ?1`) and **fail closed** when `current_tenant_scope()` returns `None`.

---

## 4. Database-Per-Tenant SQLite `3.55.0` Low-RAM Spine & Inode Migration Fast-Path

### 4.1 Boot-Time `sqlite3_config` + Per-Tenant PRAGMAs

Invoke once via `std::sync::Once` **before** opening the first SQLite connection (`sqlite3_config` returns `SQLITE_MISUSE` after `sqlite3_initialize()`; verify `rc == 0` / `SQLITE_OK`, or fall back to per-connection `sqlite3_db_config(db, SQLITE_DBCONFIG_LOOKASIDE, NULL, 0, 0)`):
- `SQLITE_CONFIG_LOOKASIDE (13) -> (0, 0)` — eliminates `~120 KiB` default lookaside per connection.
- `SQLITE_CONFIG_SMALL_MALLOC (27) -> 1` — avoids oversized page pre-allocations.
- `SQLITE_CONFIG_MMAP_SIZE (22) -> (0i64, 0i64)` — prevents per-DB mmap RSS bloat.

Per-tenant connection PRAGMAs:
```sql
PRAGMA busy_timeout = 3000;
PRAGMA journal_mode = WAL;          -- NEVER place WAL files on NFS/network filesystems!
PRAGMA synchronous = NORMAL;
PRAGMA cache_size = -64;            -- 64 KiB per tenant (-512 for control plane)
PRAGMA temp_store = FILE;
PRAGMA mmap_size = 0;
PRAGMA wal_autocheckpoint = 0;      -- Checkpointed by dirty-flagged central sweeper
PRAGMA journal_size_limit = 8388608;
PRAGMA optimize = 0x10002;
```
- Set `PRAGMA soft_heap_limit = <bytes>` (`clamp(MemTotal / 256, 16 MiB, 32 MiB)`) — remembering it is an **advisory library-wide SQLite ceiling**, not a hard OS RSS cap!
- Always use **`BEGIN IMMEDIATE`** for write transactions, and avoid N+1 `for` loops awaiting individual `get_setting` / `get_permission` queries inside async handlers — batch into ONE `SELECT key, value` query.

### 4.2 Inode-Verified `(dev, ino)` + `PRAGMA user_version` Fast-Path

Cache `(st_dev, st_ino)` for migrated DB paths in a bounded `AHashMap` only when `metadata.len() >= 16_384` and `PRAGMA user_version == SCHEMA_VERSION` (never write `PRAGMA schema_version`!). Re-hydrating a warm tenant skips all DDL checks (`0` schema queries), while deleting and recreating a tenant DB file produces a brand-new inode and automatically re-runs migrations!

---

## 5. AEAD Secret Vault (`XChaCha20-Poly1305`) & Keyed HMAC Routing

- **Encrypt Credentials at Rest:** Use `XChaCha20-Poly1305` (192-bit / 24-byte random nonce — collision-safe for random generation at scale) or `AES-256-GCM` (strictly non-repeating 96-bit nonce) in a versioned envelope `v1 || nonce || ciphertext || tag` with **AAD** binding `(factory_id, tenant_id, version)` so ciphertexts cannot be transplanted across tenant rows.
- **Domain-Separated Keyed HMAC Paths:** Derive public webhook/tenant URL slugs via `HMAC_SHA256(K_route, "webhook-v1:" || secret)` with a dedicated routing key rather than raw secrets or unkeyed SHA-256, and always redact secrets across HTTP error chains and structured logs.

---

## 6. High-Throughput Ingress, Dual-Lane `ResourceGovernor` & Port Probing

- **Multi-Worker UDS (`UnixListener`) + `SO_REUSEPORT`:** Behind a same-host Nginx reverse proxy, binding worker Unix Domain Sockets (`/run/<service>/node_01..16.sock`) avoids TCP ephemeral source-port exhaustion on the single `Nginx -> localhost` loopback hop and skips loopback TCP overhead (still consumes FDs and is single-host). Pair TCP `SO_REUSEPORT` `listen(backlog)` with kernel `net.core.somaxconn` (established accept queue) and `net.ipv4.tcp_max_syn_backlog` (incomplete SYNs).
- **Dual-Lane `ResourceGovernor` & Panel Load Shedding:** Separate `update_processing` (`512–2048` permits) from `interactive_processing` (`256–512` permits) so interactive callbacks/payments stay instant during bulk floods. Wrap web/MiniApp HTTP routers in a `try_acquire_owned()` middleware returning `503 Service Unavailable` on overload.
- **Dedicated Per-Tenant HTTP Port Probing & `AddrInUse` Auto-Migration:** Probe OS availability with `TcpListener::bind("127.0.0.1:<port>")` before assigning a tenant port, and on startup auto-migrate any persisted port hitting `io::ErrorKind::AddrInUse` to the next live free port rather than crash-looping!
- **Self-Healing Loopback `/health` Watchdog:** Probe `/health` every `20s` (`3s` timeout); at 3 consecutive failures trigger off-worker memory reclamation; at 5 consecutive failures exit non-zero so `systemd` (`Restart=always`) replaces a wedged daemon.

---

## 7. Lock-Free Rotating Logger, Cooperative Central Sweeper & OS Reclamation

### 7.1 Lock-Free Bounded `15 MiB` Rotating File Logger
Never write directly to an unbounded `.log` file or acquire a synchronous file mutex on Tokio worker threads. Push log strings via `std::sync::mpsc::sync_channel::<String>(16_384)` using non-blocking `try_send` (counting drops atomically on saturation) to one dedicated OS writer thread that rotates atomically when `written >= 15 * 1024 * 1024` (`rename(".log", ".log.1")`).

### 7.2 ONE Cooperative Event-Gated Central Sweeper
**Never spawn a per-tenant `tokio::time::interval` loop.** Run ONE central `30s` sweeper (`MissedTickBehavior::Skip`):
1. Skip tenants whose atomic `db_dirty` / feature flags are `false`.
2. Yield cooperatively every 8 tenants (`if idx % 8 == 7 { tokio::task::yield_now().await; }`).
3. Checkpoint WAL (`PRAGMA wal_checkpoint(PASSIVE); PRAGMA shrink_memory;`) strictly when `db_dirty.swap(false, AcqRel)`.
4. Offload heavy OS reclamation strictly into **`tokio::task::spawn_blocking`**:
   - Per-connection `PRAGMA shrink_memory` (`sqlite3_db_release_memory`) + `sqlite3_release_memory(i32::MAX)` (note: `sqlite3_release_memory` requires `SQLITE_ENABLE_MEMORY_MANAGEMENT`, otherwise no-op).
   - Periodic `jemalloc` flush (`_rjem_mallctl("epoch")`, `arena.4096.purge`/`decay`, `thread.tcache.flush`, on non-MSVC targets) + Linux glibc `malloc_trim(0)`.
