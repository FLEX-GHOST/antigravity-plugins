# Multi-Tenant Telegram Bot Factory Architecture Blueprint (Any Language)

Production-grade, zero-bloat blueprint for building a **single-process or horizontally sharded multi-tenant Telegram Bot Factory** in **Rust (`1.101+`), Go (`1.26–1.27+`), Python (`3.13/3.14+`), or TypeScript/Node.js (`22/24+`)** that achieves:
- **Sub-5 ms webhook ACK** and **zero cold-start latency** on every bot's first message,
- **Ultra-low RAM** not only while tenants are idle, but under **all-active simultaneous bursts**,
- **Zero synthetic per-chat send caps** (reactive server-authoritative HTTP `429` only),
- **100% sovereign tenant isolation** across storage, runtime memory, credentials, metrics, and control planes.

---

## 1. Hierarchical Multi-Tenancy & Sovereign Six-Dimension Isolation

Model every multi-tenant bot platform as a strict four-level isolation hierarchy:

```text
Control Plane (Meta-Factory)
 └── Tenant Factory (factory_id: sovereign reseller / workspace)
      └── Sub-Bot (bot_id: validated numeric ID + opaque route hash)
           └── Chat / Group (bare_chat_id: normalized -100 / negative ID)
```

Treat every **Tenant Factory** as an **Isolated Sovereign Black Box** across all six dimensions:
1. **Storage & Disk Isolation:** Every control-plane SQL query filters strictly by `WHERE factory_id = ?1`. Each sub-bot owns an isolated per-bot SQLite database file (`factories/{factory_id}/sub_bots/{bot_id}/bot.db`) or isolated schema/tenant partition.
2. **Runtime Scope Propagation (With Explicit Security Caveat):** Propagate immutable tenant scope (`bot_id`, `factory_id`) via `tokio::task_local!` (Rust), `context.WithValue` (Go), `contextvars.ContextVar` (Python), or `AsyncLocalStorage` (Node.js) so shared helpers build collision-proof keys (`"{bot_id}:{bare_chat_id}"`).
   - **Important Security Boundary:** In-process task/async locals prevent *accidental* state cross-contamination; they are **NOT** a memory-isolation boundary against compromised code in the same process. Always pair scope propagation with explicit capability passing (`tenant_db`, `WHERE factory_id = ?1`) and **fail closed** if scope is missing.
3. **Metrics & Telemetry Isolation:** Never show cross-tenant aggregates or synthetic fake limits inside a tenant's dashboard or Mini App. Read live memory, disk, active groups, and counters strictly from real runtime/OS/DB sources.
4. **Zero Cross-Tenant Authority:** Even the platform owner of Factory A MUST be treated as a regular unprivileged user (`is_admin = false`) inside any bot belonging to Factory B.
5. **Subscriptions, Add-Ons & Notifications Isolation:** Paid plans, feature flags, expiry reminders, and add-on blocks remain strictly scoped to `(factory_id, bot_id)`.
6. **Silent Out-of-Scope Rejection:** Requesting a resource belonging to another `factory_id` returns exact `Entity Not Found` with zero leakage of cross-tenant existence.

---

## 2. Edge, Kernel, Reverse-Proxy & 0-RTT Webhook Ingress

### 2.1 Linux Kernel & File Descriptor Math (No Myths)

| Kernel / Proxy Parameter | Exact Role | Production Guidance |
| :--- | :--- | :--- |
| `net.core.somaxconn` | Caps **established** TCP connections waiting in `accept()` (Linux default `4096` since 5.4). | Raise to `65535`–`262144` when matching `listen(backlog)` under massive burst traffic. |
| `net.ipv4.tcp_max_syn_backlog` | Caps incomplete `SYN_RECV` half-open connections (separate from `somaxconn`). | Raise alongside `somaxconn` (`16384`–`65535`) for edge burst resilience. |
| `RLIMIT_NOFILE` (`LimitNOFILE=`) | Per-process FD cap covering **every** listener, accepted socket, upstream HTTP socket, SQLite DB/WAL/SHM file, and log file. | Set `LimitNOFILE=1048576` in `systemd`; dynamically compute active tenant working-set budget from live `RLIMIT_NOFILE`. |
| Nginx `worker_connections` | Counts **both** downstream client sockets AND upstream proxy sockets per worker; cannot exceed `worker_rlimit_nofile`. | Set `worker_rlimit_nofile >= 2 * worker_connections`. |

### 2.2 Multi-Worker Unix Domain Sockets (`UDS`) vs Loopback TCP

Running $W$ worker sockets (`/run/<service>/node_01..16.sock`) behind Nginx on the same host (or TCP `SO_REUSEPORT` listeners):
- **Why UDS Helps on Single-Host Proxy Hops:** Eliminates TCP ephemeral source-port exhaustion on the single `Nginx -> 127.0.0.1:<port>` loopback 4-tuple and bypasses TCP loopback stack overhead.
- **Exact Trade-Offs:** UDS still consumes one FD per active connection and works only on a single host; for multi-host scaling, use TCP/HTTP keep-alive pools to backend nodes.

### 2.3 Portable Nginx Upstream & Webhook Survival Configuration

```nginx
upstream factory_webhooks {
    server unix:/run/bot-factory/node_01.sock;
    server unix:/run/bot-factory/node_02.sock;
    # ... scale workers to CPU count
    keepalive 32;              # Idle upstream keepalive cache per Nginx worker
    keepalive_timeout 60s;     # Upstream idle timeout (downstream Nginx default is 75s)
}

location @webhook_502 { return 502; }
location @webhook_503 { return 503; }
location @webhook_504 { return 504; }

location /webhook/ {
    proxy_intercept_errors off;   # CRITICAL: Never turn 5xx into 200 OK HTML error pages!
    error_page 502 =502 @webhook_502;
    error_page 503 =503 @webhook_503;
    error_page 504 =504 @webhook_504;
    proxy_pass http://factory_webhooks;
    proxy_http_version 1.1;       # Required for upstream keepalive pooling
    proxy_set_header Connection "";
    proxy_connect_timeout 3s;
    proxy_send_timeout 5s;
    proxy_read_timeout 10s;
}
```

### 2.4 Cloudflare WAF & Telegram Source Ranges (Scoped Rule, Not Global Bypass)

- Telegram's official webhook documentation publishes source CIDR blocks **`149.154.160.0/20`** and **`91.108.4.0/22`** (noting ranges may evolve). Operational RIPE NCC ASNs **`AS62041`** and **`AS44907`** cover Telegram egress in practice but are **not** an official Telegram SLA.
- **Prefer a Scoped Cloudflare Custom WAF Rule** over a broad IP Access `Allow` rule (which bypasses WAF protections across the whole zone):
  - Expression: `starts_with(http.request.uri.path, "/webhook/") and (ip.src in {149.154.160.0/20 91.108.4.0/22} or ip.src.asnum in {62041 44907})`
  - Action: **Skip** Managed Challenge / JS Challenge / Under Attack Mode.
- **Zero-Trust Auth Rule:** Neither IP/ASN allowlists nor URL path hashes replace constant-time verification of **`X-Telegram-Bot-Api-Secret-Token`**!

### 2.5 Four-Stage Ingress Gate, 0-RTT Delete Fast-Path & Dual-Lane Concurrency

Execute these gates in exact order before hydrating any tenant DB:
1. **Constant-Time `X-Telegram-Bot-Api-Secret-Token`** check BEFORE JSON parsing → `401 Unauthorized` on mismatch.
2. **Unpoisoned Negative Route-Hash Cache** (`60s` TTL, bounded `1,000` entries): unknown/revoked route hashes return `200 OK` instantly with zero DB queries (invalidate immediately on bot creation; NEVER cache transient DB errors!).
3. **Message Age Gate (`60s`) With Mandatory Interactive/State Exemptions:**
   - Drop stale ordinary chat messages older than `60s` to prevent restart backlog floods.
   - **STRICTLY EXEMPT** `callback_query`, `inline_query`, `chosen_inline_result`, `pre_checkout_query`, `chat_member`, `my_chat_member`, and `widget_query` (callbacks carry the original message's old `date`; payments and membership changes must never be dropped!).
4. **Post-Activation Watermark:** Drop non-interactive updates where `update_date < tenant_activated_at`.

**0-RTT Synchronous Webhook Delete Fast-Path:**
Per Telegram's official *"Making requests when getting updates"* specification, a webhook HTTP `200 OK` response may directly carry **one** Bot API method payload as JSON (`Content-Type: application/json`):
```json
{"method":"deleteMessage","chat_id":-1001234567890,"message_id":4201}
```
When an incoming group message violates an active in-memory lock (photo/link/forward/poll/inline-bot lock) verifiable purely from L1 cache with zero DB/network awaits, return the `deleteMessage` JSON directly in the HTTP `200 OK` response — cutting deletion latency by an entire outbound HTTPS roundtrip!

**Dual-Lane Concurrency & Panel Load Shedding:**
- Split worker admission into two bounded semaphores (`ResourceGovernor`):
  - `update_processing`: `(cpus * 128).clamp(512, 2048)` permits for regular chat/moderation messages.
  - `interactive_processing`: dedicated `256–512` permits exclusively for `callback_query`, `inline_query`, `pre_checkout_query`, `chat_member`, `my_chat_member`, and `widget_query`.
- Wrap Dashboard / Mini App HTTP routes in a separate `try_acquire()` concurrency limiter returning `503 Service Unavailable` under spikes so web traffic can never starve webhooks.
- Run a loopback `/webhook/health` self-healing watchdog (`20s` interval, `3s` timeout): at 3 consecutive failures purge OS memory off-worker; at 5 consecutive failures exit non-zero so `systemd` (`Restart=always`) replaces a wedged process cleanly.

---

## 3. Database-Per-Tenant SQLite Hyperscale Storage

### 3.1 Registered Tenants vs. Bounded Active Working Set

> **Critical Architectural Distinction:** Never design or claim that `100,000` simultaneously open SQLite connections fit inside one process. A single server easily stores **100,000+ registered tenants on disk** while keeping a **strictly bounded active working set** of open DB handles / `AppContext` entries in RAM sized dynamically from `/proc/meminfo` (`MemAvailable`) and `RLIMIT_NOFILE`.

- **Lease / Pin Protocol on LRU Eviction:** Every request acquires a short-lived handle/lease (`Arc<AppContext>` in Rust, reference-counted handle under `sync.RWMutex` in Go, pool checkout in Python/Node). Eviction removes the tenant from the active map and closes/checkpoints the DB **only after in-flight leases drop to zero** and `last_activity >= MIN_IDLE_SECS` (`60s`), skipping tenants with active long-lived sessions (voice calls, live broadcasts).
- **3-Tier Hash Directory Sharding (Optional Operational Hygiene):** Modern ext4 (HTree) and XFS index large directories natively, so sharding is not a SQLite requirement; however, sharding `sub_bots/{h[0..2]}/{h[2..4]}/{h[4..6]}/{bot_id}/` keeps `ls`, `rsync`, backup scripts, and file managers fast at 100K+ tenants.

### 3.2 Boot-Time SQLite Low-RAM Configuration & Per-Connection PRAGMAs

Default SQLite allocates `~2 MiB` page cache + `~120 KiB` lookaside buffer **per connection**. Configure once at process startup **before** opening the first DB (`sqlite3_config` returns `SQLITE_MISUSE` if called after `sqlite3_initialize()`; always check `rc == SQLITE_OK`):
- `sqlite3_config(SQLITE_CONFIG_LOOKASIDE, 0, 0)` (global; per-connection alternative: `sqlite3_db_config(db, SQLITE_DBCONFIG_LOOKASIDE, NULL, 0, 0)`)
- `sqlite3_config(SQLITE_CONFIG_SMALL_MALLOC, 1)`
- `sqlite3_config(SQLITE_CONFIG_MMAP_SIZE, 0, 0)`

Per-connection PRAGMAs:
```sql
PRAGMA busy_timeout = 3000;
PRAGMA journal_mode = WAL;          -- NEVER place WAL files on NFS/network filesystems!
PRAGMA synchronous = NORMAL;
PRAGMA cache_size = -64;            -- 64 KiB per sub-bot (-512 for control-plane DB)
PRAGMA temp_store = FILE;           -- Avoid RAM-pinned temp B-trees
PRAGMA mmap_size = 0;               -- Prevent per-DB mmap RSS inflation
PRAGMA wal_autocheckpoint = 0;      -- Driven deterministically by dirty-flagged sweeper
PRAGMA journal_size_limit = 8388608;
PRAGMA optimize = 0x10002;          -- Run on first open & periodically
```
- **Memory Limit Caveats:**
  - `PRAGMA soft_heap_limit = <bytes>` (`sqlite3_soft_heap_limit64`) is **advisory and library-wide** across SQLite allocations — it is NOT a hard process RSS ceiling.
  - `sqlite3_release_memory(N)` requires SQLite compiled with `SQLITE_ENABLE_MEMORY_MANAGEMENT` (otherwise it is a no-op); use per-connection `PRAGMA shrink_memory` (`sqlite3_db_release_memory(db)`) for portable reclamation!
  - WAL mode maintains `-wal` and `-shm` companion files consuming extra FDs (measure exact FD count per driver/VFS rather than assuming a fixed constant).
  - Always open write transactions with **`BEGIN IMMEDIATE`** to avoid read-to-write upgrade `SQLITE_BUSY` deadlocks.

### 3.3 Inode-Verified Zero-Overhead Migration Fast-Path & Zero N+1 Queries

- **Inode + `PRAGMA user_version` Fast-Path:** Store `(st_dev, st_ino)` for each migrated DB path in a bounded in-memory set (only when `file_size >= 16 KiB` and `PRAGMA user_version == CURRENT_SCHEMA_VERSION`; never write `PRAGMA schema_version`!). Re-hydrating a warm tenant skips all `CREATE TABLE` DDL (`0` schema queries), while deleting and recreating a bot's DB file produces a brand-new inode and automatically triggers clean schema initialization!
- **Batch SQL Reads on Panels:** Never loop `for perm in perms { db.get_permission(chat, perm).await }`. Fetch the entire group's permissions/settings in **one** query (`SELECT key, value FROM group_permissions WHERE chat_id = ?1`) — cutting 15–30 roundtrips to 1!
- **Write-Dedup TTL Guards:** Guard repetitive per-message metadata `UPSERT`s (`register_or_update_group`) behind an in-memory TTL cache invalidated immediately on group status change or purge.

---

## 4. Cryptographic Token Vault & Domain-Separated Routing

### 4.1 AEAD Encryption at Rest (`XChaCha20-Poly1305` / `AES-256-GCM`)

NEVER store raw Telegram bot tokens in plaintext SQL tables:
- **Preferred Cipher:** **XChaCha20-Poly1305** with cryptographically random **192-bit (24-byte) nonces** (dramatically safer for random nonce generation at scale than 96-bit nonces) — OR **AES-256-GCM / IETF ChaCha20-Poly1305** with strictly non-repeating 96-bit nonces (monotonic counter or key rotation well below birthday limits).
- **Versioned Envelope + AAD:** Store `v1 || nonce || ciphertext || tag` and bind `AAD = "bot-token:v1:" || factory_id || ":" || bot_id` so a ciphertext copied from Tenant A's row cannot decrypt under Tenant B!
- **Key Storage:** Load the 32-byte Master Key (KEK) from a secret manager / restricted `0600` keyfile outside the DB, supporting key rotation via the version prefix.

### 4.2 Domain-Separated Keyed HMAC Webhook Routing + Outbound Redaction

- **Inbound Webhook Path:** Derive the public URL path using a **separate routing key** `K_route` via domain-separated HMAC-SHA-256:
  ```text
  route_id = hex(HMAC_SHA256(K_route, "telegram-webhook-v1:" || bot_token))[0..32]
  webhook_url = "https://edge.example.com/webhook/" || route_id
  ```
  Unlike plain unkeyed `SHA-256(bot_token)`, a leaked access log containing `route_id` cannot be offline dictionary-checked without `K_route`. Always verify `X-Telegram-Bot-Api-Secret-Token` in constant time as the primary authenticator!
- **Mandatory Outbound Redaction:** Because Telegram's Bot API endpoint URL itself contains `/bot<id>:<secret>/<method>`, sanitize **every** HTTP client error chain and structured log line with a recursive token scrubber so transport failures never print raw tokens.

---

## 5. All-Active Ultra-Low-RAM Runtime Spine & Daemon Operations

1. **Lean Active Spine:**
   - Replace per-tenant `DashMap::new()` (`CPU*4` cache-aligned shards per map) with single-lock `CompactMap<K, V> = RwLock<AHashMap<K, V>>` (or Go `sync.RWMutex` + `map`) and lazy `OnceLock<CompactMap<...>>` for optional caches (`0` heap bytes until used).
   - Merge positive + confirmed-negative TTL entries into one `(Option<Arc<V>>, Instant)` value (NEVER cache transient errors!).
   - Share static dictionaries, command tables, and branding via immutable shared references (`Arc<StaticConfig>`).
2. **Event-Gated Cooperative Central Sweeper:**
   - **Zero per-bot background timers.** Run ONE central `30s` sweeper inspecting per-tenant atomic flags (`db_dirty`, `has_expiry_timers`, `has_scheduled_jobs`), yielding cooperatively every 8 tenants, checkpointing WAL (`PASSIVE`) + `PRAGMA shrink_memory` ONLY when `db_dirty` was set, and offloading OS allocator reclamation (`jemalloc` `arena.4096.purge` + `thread.tcache.flush`, glibc `malloc_trim(0)`, `sqlite3_release_memory`) to blocking worker threads.
3. **Lazy Heavy Subsystems & Immediate MTProto Receiver Drop:**
   - Never block tenant hydration on MTProto handshakes or voice/media engines; connect lazily on first explicit command with `8–10s` timeouts and `120s` idle auto-disconnect.
   - **Critical Webhook-Mode MTProto Invariant:** When an auxiliary MTProto client is opened in webhook mode (e.g., solely for `@username` resolution or voice calls), **drop the MTProto incoming `updates` channel receiver immediately upon creation** so its network runner never buffers unconsumed update structs in RAM!
4. **Lock-Free Bounded Rotating File Logger:**
   - Never acquire a synchronous file mutex or write unbounded `.log` files directly on async worker threads. Push formatted log lines through a bounded non-blocking channel (`try_send` dropping on saturation with an atomic dropped counter) to a dedicated OS logger thread that rotates atomically at a hard size cap (e.g., `15 MiB` → `.log.1`).
5. **Dedicated Per-Tenant MiniApp Port Probing & `AddrInUse` Auto-Migration:**
   - If each Tenant Factory spawns a dedicated local MiniApp HTTP port behind Nginx, probe real OS availability via `TcpListener::bind("127.0.0.1:<port>")` when allocating a port, AND on startup if a persisted port returns `AddrInUse`, automatically migrate to the next verified free port and persist the update instead of failing in a crash loop!

---

## 6. Zero-Synthetic-Cap Execution Engine, Coalescing & Heavy Offloading

- **Zero Synthetic Per-Chat Send Caps:** Fire interactive commands and group replies immediately at `0 ms`. Honor ONLY real Telegram HTTP `429` integer `parameters.retry_after` strictly isolated per `(bot_hash, bare_chat_id)` (never pause unrelated chats, never show fake countdown toasts, never push GCRA TAT by `deadline + burst`). Reserve proactive GCRA (`~28–30 msg/s`, paid `1,000 msg/s`) strictly for outbound mass broadcasts.
- **0ms Single-Flight Panel Coalescing + `#636` Unlock:** Execute `answerCallbackQuery` concurrently (`join!`) or BEFORE heavy edits (`tdlib/telegram-bot-api#636` blocks the user's next click until answered!). Coalesce rapid `editMessage*` taps per `(bot_hash, bare_chat_id, msg_id)` behind a `0 ms` single-flight revision-ordered slot with `PANEL_LAST_HASH` zero-HTTP dedup, smart markup-into-full-edit merge, and silent `"message is not modified"` handling.
- **Semaphore-Gated Heavy Work Offloading (With Scope Propagation):** Offload media downloads, audio fingerprinting, ffmpeg transcoding, and slow third-party API lookups to bounded background tasks (`Semaphore(N)`) while **explicitly re-attaching tenant scope** (`with_bot_scope` / `ctx` / `ContextVar` / `AsyncLocalStorage`) — spawning an unscoped task causes silent cross-tenant `__unscoped__` cache collisions!
- **Real-Time Force-Sub Race Guard:** Capture `probe_started_at` BEFORE sending `getChatMember` and write to the live cache only if `probe_started_at >= existing.updated_at` so stale HTTP responses never overwrite fresher `chat_member` webhook events; negative-cache `ChannelInaccessible` for `60s` and clear on live `chat_member`.
- **Clean Tenant Teardown Order:** On stop/delete: (1) abort active worker handle → (2) evict from active working set → (3) close voice/media sessions (`<= 2s` timeout) → (4) clear all per-bot caches → (5) `PRAGMA wal_checkpoint(TRUNCATE)` + `PRAGMA shrink_memory` → (6) remove tenant entries from global registries & route hash maps.

---

## 7. Exact Cross-Language Implementation Recipes (Verified Dec 2026)

### 7.1 Rust (`1.101`, Tokio `1.55`, Axum `0.8.9`, Reqwest `0.13.5`)

```rust
use ahash::AHashMap;
use std::{sync::{Arc, OnceLock, RwLock}, time::Duration};

pub type CompactMap<K, V> = RwLock<AHashMap<K, V>>;

tokio::task_local! {
    pub static BOT_SCOPE: Arc<str>;
}

/// Safe read (NEVER use panicking `.with()` in shared library helpers!)
pub fn current_bot_scope() -> Option<Arc<str>> {
    BOT_SCOPE.try_with(Arc::clone).ok()
}

/// Spawned tasks do NOT inherit Tokio task-locals — ALWAYS propagate explicitly!
pub fn spawn_scoped<F>(fut: F) -> tokio::task::JoinHandle<F::Output>
where
    F: std::future::Future + Send + 'static,
    F::Output: Send + 'static,
{
    match current_bot_scope() {
        Some(scope) => tokio::spawn(BOT_SCOPE.scope(scope, fut)),
        None => tokio::spawn(fut),
    }
}

/// One shared global HTTP client pool (strictly < api.telegram.org nginx 65-75s keepalive!)
pub fn telegram_http_client() -> &'static reqwest::Client {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        reqwest::Client::builder()
            .pool_idle_timeout(Duration::from_secs(50))
            .pool_max_idle_per_host(256)
            .connect_timeout(Duration::from_secs(5))
            .timeout(Duration::from_secs(20))
            .build()
            .expect("valid telegram reqwest client")
    })
}
```
*(Note: `tikv-jemallocator` targets Unix/Linux/macOS, not MSVC Windows; `tokio` `1.55+` `full` dropped `parking_lot`.)*

### 7.2 Go (`1.26–1.27`, `net/http`, `database/sql`)

```go
package factory

import (
	"context"
	"database/sql"
	"net/http"
	"sync"
	"time"
)

type tenantScopeKey struct{} // Unexported private key prevents package collisions

type TenantScope struct {
	FactoryID string
	BotID     int64
}

func WithTenantScope(ctx context.Context, s TenantScope) context.Context {
	return context.WithValue(ctx, tenantScopeKey{}, s)
}

func TenantScopeFrom(ctx context.Context) (TenantScope, bool) {
	s, ok := ctx.Value(tenantScopeKey{}).(TenantScope)
	return s, ok
}

// One shared HTTP client: explicitly set MaxIdleConnsPerHost (zero defaults to 2!)
// and IdleConnTimeout <= 50s (< api.telegram.org nginx keepalive). Always drain & close resp.Body!
var TelegramHTTPClient = &http.Client{
	Timeout: 20 * time.Second,
	Transport: &http.Transport{
		MaxIdleConns:        256,
		MaxIdleConnsPerHost: 64,
		IdleConnTimeout:     50 * time.Second,
	},
}

// Lease-pinned active tenant DB working set (never close a *sql.DB while in use!)
type leasedDB struct {
	db       *sql.DB
	inFlight int
	lastUsed time.Time
	evicted  bool
}

type TenantDBPool struct {
	mu     sync.RWMutex
	active map[int64]*leasedDB
}
```
*(Choose `modernc.org/sqlite` for CGo-free cross-compilation or `mattn/go-sqlite3` for native CGo performance; pass `ctx` explicitly to every spawned goroutine.)*

### 7.3 Python (`3.13` / `3.14`, `asyncio`, `aiohttp` / `httpx`)

```python
from contextvars import ContextVar
import aiohttp
import httpx

# Define ContextVar at module scope!
CURRENT_BOT_SCOPE: ContextVar[str | None] = ContextVar("bot_scope", default=None)

async def run_with_scope(bot_scope: str, coro):
    # Portable across Python 3.13 AND 3.14 (`with var.set(x):` is 3.14-only!)
    token = CURRENT_BOT_SCOPE.set(bot_scope)
    try:
        return await coro
    finally:
        CURRENT_BOT_SCOPE.reset(token)

# Option A: aiohttp shared session (keepalive_timeout <= 50s for api.telegram.org nginx)
def make_aiohttp_session() -> aiohttp.ClientSession:
    connector = aiohttp.TCPConnector(keepalive_timeout=50.0, limit=256, limit_per_host=64)
    return aiohttp.ClientSession(connector=connector, timeout=aiohttp.ClientTimeout(total=20))

# Option B: httpx shared client
def make_httpx_client() -> httpx.AsyncClient:
    limits = httpx.Limits(max_connections=256, max_keepalive_connections=64, keepalive_expiry=50.0)
    return httpx.AsyncClient(limits=limits, timeout=20.0)
```
- **Critical Python `aiosqlite` Warning:** `aiosqlite.connect(...)` spawns **one dedicated OS worker thread per open connection**! Opening 1,000 tenant DBs simultaneously creates 1,000 OS threads — enforce a **strictly bounded lease-pinned LRU working set** (e.g., `<= 64–128` open `aiosqlite` connections) or move high-density multi-tenant factories to PostgreSQL (`asyncpg`) / Rust / Go.
- Note: `asyncio.create_task()` copies the current `ContextVar` snapshot automatically, so track and cancel tenant tasks cleanly on eviction.

### 7.4 TypeScript / Node.js (`Node 22/24`, `undici`, `AsyncLocalStorage`)

```ts
import { AsyncLocalStorage } from 'node:async_hooks';
import { Agent } from 'undici';

export interface TenantScope {
  readonly factoryId: string;
  readonly botId: string;
}

export const tenantStorage = new AsyncLocalStorage<TenantScope>();

// ALWAYS prefer `.run()` over `.enterWith()` to prevent scope leaks across async chains!
export function runWithTenant<T>(scope: TenantScope, fn: () => Promise<T>): Promise<T> {
  return tenantStorage.run(Object.freeze({ ...scope }), fn);
}

// CRITICAL undici caveat: setting ONLY keepAliveTimeout is NOT a hard max (server hints extend up to 600_000ms!).
// MUST set BOTH keepAliveTimeout AND keepAliveMaxTimeout <= 50_000ms for api.telegram.org!
export const telegramAgent = new Agent({
  connections: 64,
  keepAliveTimeout: 50_000,
  keepAliveMaxTimeout: 50_000,
  keepAliveTimeoutThreshold: 2_000,
});
```
- **Critical `better-sqlite3` Warning:** `better-sqlite3` is **synchronous** and blocks the Node.js event loop while a query executes. Keep hot queries microsecond-fast and indexed, enforce a strictly bounded lease-pinned LRU connection cap, and move any heavy migrations, scans, or VACUUM/checkpoint work into `worker_threads`!

---

## 8. First-Shot Production Verification Checklist

Before shipping any multi-tenant Telegram Bot Factory, verify all five gates:
1. **Static Audit Gate:** `python3 scripts/tg_audit.py <project_dir> --strict` exits `0` (0 ERROR, 0 WARN).
2. **Idle Baseline Proof:** Boot with all registered tenants loaded in the route table → verify `RSS` stays lean, FD count stays low (`ls /proc/<pid>/fd | wc -l`), and `0` idle MTProto/voice sockets are open.
3. **All-Active Burst Stress Proof:** Send concurrent webhook updates to ALL active tenants simultaneously → verify p99 webhook HTTP ACK `< 20 ms`, zero `502`/`503` drops, zero `SQLITE_BUSY` errors, and stable post-sweeper RSS reclamation.
4. **Sovereign Isolation Proof:** Verify Tenant A's owner gets `is_admin = false` on Tenant B's bot, cross-tenant API queries return `404 Entity Not Found`, and spawned heavy commands preserve `BOT_SCOPE` with zero `__unscoped__` cache leaks.
5. **Clean Teardown & Restart Proof:** Stop/delete an active bot → verify worker aborted, voice closed, WAL truncated, route hash evicted, and recreating the bot on a fresh DB inode re-runs migrations and responds immediately on message #1.
