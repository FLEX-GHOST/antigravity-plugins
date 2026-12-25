# Ultra-Low-RAM All-Active Hyperscale & Zero-First-Message-Latency Architecture

Systems-level memory, storage, allocator, and hydration engineering for running thousands to 100K+ Telegram bots inside a single process — achieving **instant first-message response** AND **minimal RSS even in the worst case when ALL bots are simultaneously active**.

---

## 1. The All-Active Worst-Case Law

Do **not** design multi-tenant memory stability around the assumption that 95% of tenants stay idle. A platform-wide announcement, viral group surge, or bot restart can activate every tenant at the exact same second.

Engineering goal: **simultaneous instant cold-start AND tiny per-active-tenant footprint** by separating a razor-thin **Active Spine** from lazily loaded heavy subsystems.

---

## 2. Lean Active Spine & Merged Per-Tenant Cache Layouts

### 2.1 Ban Per-Tenant `DashMap` Shard Explosion

`DashMap::new()` allocates `num_cpus * 4` cache-aligned shards (e.g., 32–64 `HashMap` + `RwLock` buckets) **per map instance**. Putting 10 `DashMap`s inside each bot's `AppContext` wastes tens of kilobytes of empty shard arrays per bot (`× 10,000 bots = hundreds of MB of pure empty metadata!`).

- **Process-global maps** (routing tables, dedup caches, GCRA pacers): use `DashMap` with `ahash::RandomState` and **explicit compact shard counts** (`2`, `4`, `8`, or `16` shards) + periodic `shrink_dashmap_if_bloated(map, min_cap)` when `cap > floor && len * 8 < cap`.
- **Per-tenant hot caches** (single-bot contention is low): use `type CompactMap<K, V> = std::sync::RwLock<ahash::AHashMap<K, V>>` (zero shard overhead, shrinks cleanly to `capacity == 0` when empty!).
- **Zero-byte lazy optional caches:** Wrap rarely-used per-bot caches (custom triggers, pending admin wizard inputs, active broadcasts, aliases) in `OnceLock<CompactMap<...>>` so bots that never use those features pay **0 heap bytes**!

### 2.2 Unified Positive + Negative TTL Caches (Zero Poisoning)

Never maintain parallel maps (`positive_cache`, `negative_cache`, `timestamps`) that duplicate keys and hashes. Store `(Option<Arc<V>>, Instant)` in **one** `CompactMap`:
- **Confirmed Negative Caching:** When Telegram Bot API returns a valid `ok: true` negative answer (e.g., owner is not Premium, setting does not exist), cache `None` with a bounded TTL (`60s`) to eliminate repeated lookups.
- **Zero Error Poisoning:** NEVER cache transient network timeouts, 5xx errors, or DB I/O failures as negative entries!
- **Tiered Per-Bot Entry Caps:** Give sub-bots tight practical caps (e.g., `64–256` entries per cache table) vs larger caps (`512–1,024`) for the central control plane, evicting expired entries first and 25% excess on overflow.

### 2.3 Zero-Duplication Shared Immutable State

Never clone static command dictionaries, shared branding/templates, or base transport URLs into each tenant's heap. Share a single immutable `Arc<SharedCommands>` / `Arc<ScopeBranding>` across all tenants in the scope; each tenant stores ONLY its unique `bot_id`, token/hash, and DB handle.

---

## 3. SQLite / libSQL Ultra-Low-RAM Multi-Tenant Heap Governance

When one process opens hundreds or thousands of per-tenant SQLite WAL databases simultaneously, default SQLite settings explode RSS (`~2 MiB` default page cache + `~120 KiB` lookaside buffer **per connection** = `> 2 GiB` per 1,000 bots!).

### 3.1 Process-Wide Boot-Time Allocator Configuration (`sqlite3_config`)

Invoke **once** via `std::sync::Once` BEFORE opening the first database connection:

```rust
// SAFETY: Invoked once before sqlite3_initialize() via std::sync::Once.
// Valid SQLite C-API configuration opcodes: LOOKASIDE(13), MMAP_SIZE(22), SMALL_MALLOC(27).
unsafe extern "C" {
    fn sqlite3_config(op: std::ffi::c_int, ...) -> std::ffi::c_int;
    fn sqlite3_release_memory(n: std::ffi::c_int) -> std::ffi::c_int;
}

pub fn init_sqlite_low_ram() {
    static ONCE: std::sync::Once = std::sync::Once::new();
    ONCE.call_once(|| unsafe {
        const SQLITE_CONFIG_LOOKASIDE: std::ffi::c_int = 13;
        const SQLITE_CONFIG_MMAP_SIZE: std::ffi::c_int = 22;
        const SQLITE_CONFIG_SMALL_MALLOC: std::ffi::c_int = 27;
        // Must execute BEFORE first SQLite initialization (returns SQLITE_MISUSE otherwise); check rc == 0 (SQLITE_OK).
        // Per-connection fallback when global config is unavailable: sqlite3_db_config(db, SQLITE_DBCONFIG_LOOKASIDE, NULL, 0, 0).
        let _ = sqlite3_config(SQLITE_CONFIG_LOOKASIDE, 0 as std::ffi::c_int, 0 as std::ffi::c_int);
        let _ = sqlite3_config(SQLITE_CONFIG_SMALL_MALLOC, 1 as std::ffi::c_int);
        let _ = sqlite3_config(SQLITE_CONFIG_MMAP_SIZE, 0i64, 0i64);
    });
}
```

### 3.2 Per-Connection PRAGMAs & Global Soft Heap Ceiling

Apply tailored PRAGMAs per tier:
- **Sub-bot tenant DB:**
  ```sql
  PRAGMA busy_timeout = 3000;
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA cache_size = -64;          -- 64 KiB (hot reads served from CompactMap!)
  PRAGMA temp_store = FILE;         -- Never pin temp sort tables in RAM
  PRAGMA mmap_size = 0;             -- Zero per-DB mmap RSS bloat
  PRAGMA wal_autocheckpoint = 0;    -- Driven deterministically by dirty-flagged sweeper
  PRAGMA journal_size_limit = 8388608;
  ```
- **Control-plane DB:** identical, with `PRAGMA cache_size = -512;` (`512 KiB`) and `journal_size_limit = 16777216;`.
- **Global Soft Heap Limit (set once):** Compute from `/proc/meminfo` `MemTotal`: `clamp(MemTotal / 256, 16 MiB, 32 MiB)` and execute `PRAGMA soft_heap_limit = <bytes>;` (advisory library-wide SQLite ceiling — NOT a hard process RSS cap!). Never place WAL databases on NFS/network filesystems.
- **Inode-Verified Migrated-DB Cache (`(dev, ino)` + `PRAGMA user_version`):** Cache `(st_dev, st_ino)` per DB path only when `file_size >= 16 KiB` and `PRAGMA user_version == CURRENT_VERSION` (never write `schema_version`!). Re-hydrating a warm tenant runs `0` DDL queries, while a deleted-and-recreated DB file gets a new inode and automatically re-runs migrations!

---

## 4. Dynamic Hardware-Aware Hot-Context LRU Budget & Allocator Reclamation

### 4.1 Compute Hot-Context Budget Dynamically from Kernel Limits

Never hardcode magic limits like `MAX_HOT_BOTS = 500`. Read both `/proc/meminfo` (`MemAvailable`) and `/proc/self/limits` (`Max open files`) asynchronously via `tokio::join!`:

```text
ram_cap = (MemAvailable_KiB * 3 / 4) / estimated_kib_per_hot_tenant   (e.g. 140 KiB)
fd_cap  = (RLIMIT_NOFILE - 512) / fds_per_tenant                      (e.g. 4 FDs: db, wal, shm, slack)
hot_budget = min(ram_cap, fd_cap).max(16)
```

When active webhook contexts exceed `hot_budget`:
1. Sort by `last_activity_timestamp` ascending (LRU).
2. Evict only entries idle `>= MIN_LRU_EVICTION_IDLE_SECS` (`60s`), skipping any tenant with active long-lived sessions (voice calls, live streams, active broadcast) and acquiring `try_lock()` on its per-tenant load lock (re-checking `last_activity >= 5s` inside the lock so a concurrent incoming webhook is never torn down!).
3. On eviction: stop background tasks, clear all `CompactMap` caches (`shrink_to_fit()`), run `PRAGMA wal_checkpoint(TRUNCATE); PRAGMA shrink_memory;`, and purge tenant entries from global RPC/custom-rights registries.

### 4.2 Event-Gated Central Sweeper (Zero Per-Bot Background Loops)

**NEVER spawn a periodic `tokio::time::interval` task per bot!** Run **ONE** central `30s` sweeper with `MissedTickBehavior::Skip`:
- Maintain atomic per-tenant feature/dirty bitflags (`has_scheduled_cleanup`, `has_expiry_timers`, `db_dirty: AtomicBool`).
- Skip every tenant whose flags are `false` — **zero DB queries on untouched or quiet tenants**.
- Yield cooperatively every 8 tenants (`if idx % 8 == 7 { tokio::task::yield_now().await; }`) so sweeping thousands of tenants never causes event-loop p99 latency spikes.
- Checkpoint WAL (`PRAGMA wal_checkpoint(PASSIVE); PRAGMA shrink_memory;`) **only** when `ctx.db_dirty.swap(false, AcqRel) == true`.
- Reclaim OS pages **off async worker threads** (`tokio::task::spawn_blocking`):
  - `sqlite3_release_memory(i32::MAX)` (requires `SQLITE_ENABLE_MEMORY_MANAGEMENT`; always pair with per-connection `PRAGMA shrink_memory` / `sqlite3_db_release_memory` for portable reclamation).
  - Every 10 ticks (`~5 min`): flush allocator arenas back to the OS (`jemalloc` `epoch` + `arena.4096.purge`/`decay` + `thread.tcache.flush`, plus glibc `malloc_trim(0)`).
  - At process boot (Linux GNU): tune glibc fallback arenas (`mallopt(M_ARENA_MAX, 2)`, `M_TRIM_THRESHOLD = 128 KiB`, `M_MMAP_THRESHOLD = 128 KiB`) to eliminate glibc per-thread 64 MiB arena fragmentation.
- **Lock-Free Bounded Rotating Logger:** Never log synchronously to an unbounded `.log` file on async workers; ship log entries through a bounded non-blocking channel (`try_send`) to a dedicated OS writer thread rotating atomically at `15 MiB` (`.log.1`).

---

## 5. Zero Cold-Start & Zero First-Message Latency Contract

1. **Ban Blocking Optional Handshakes During Context Hydration:**
   - Loading a tenant `AppContext` MUST NEVER await MTProto `SenderPool` TCP handshakes, `is_authorized()`, or voice/media engine initialization.
   - Heavy optional subsystems connect **lazily on first explicit feature call** behind a per-tenant `tokio::sync::Mutex` double-checked lock (with strict `8–10s` connect/sign-in timeouts) and disconnect automatically after `120s` of inactivity!
2. **Single-Flight Per-Tenant Hydration (`BOT_LOAD_LOCKS` + `BotActivationGuard`):**
   - When 50 simultaneous webhook updates hit a cold bot, all 50 serialize briefly on `load_lock = get_bot_load_lock(bot_id)` with double-checked lookup; the tenant hydrates **exactly once**, and idle locks are pruned automatically.
3. **Single-Roundtrip Feature-Gate Hydration Query:**
   - Replace N startup settings queries with ONE batched SQL query:
     ```sql
     SELECT
       EXISTS(SELECT 1 FROM bot_settings WHERE key LIKE 'auto\_clean\_%' ESCAPE '\'),
       EXISTS(SELECT 1 FROM bot_settings WHERE key LIKE '%:expiry\_at' ESCAPE '\'),
       (SELECT GROUP_CONCAT(user_id, ',') FROM global_ranks WHERE role = 'elevated');
     ```
4. **Bounded Keyset Pre-Warming at Boot:**
   - After binding the webhook server, asynchronously pre-warm up to `hot_budget` running tenants using keyset pagination (`WHERE tenant_id > ?1 ORDER BY tenant_id LIMIT 500`) gated by a `16`-permit `Semaphore` and `JoinSet` — zero idle MTProto/voice sockets opened.
5. **Eliminate Per-Message Write & Filter Amplification:**
   - Guard repetitive per-message `UPSERT`s (`register_or_update_group`) behind a `known_groups_cache` TTL check (invalidated immediately on group activation/purge).
   - Run independent DB + Bot API reads concurrently via `tokio::join!` / Go `errgroup` instead of sequential waterfalls.
   - Never re-run moderation/lock filters twice when an update was already screened at webhook ingestion.
   - **Immediate Webhook-Mode MTProto Receiver Drop:** Whenever an optional MTProto client is opened in webhook mode (e.g., for `@username` resolution or voice), immediately drop its incoming `updates` channel receiver so its network runner never accumulates unread update packets in RAM!
   - Keep `pool_idle_timeout <= 55s` (`50s` recommended) on the shared cloud `api.telegram.org` HTTP/1.1 client so idle sockets close cleanly before `api.telegram.org` `nginx` terminates them (`65–75s` keepalive race). Use longer keep-alive timeouts only against a self-hosted local Bot API server whose upstream keepalive timeout you control.
