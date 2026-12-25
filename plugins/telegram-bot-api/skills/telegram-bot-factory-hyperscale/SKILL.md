---
name: telegram-bot-factory-hyperscale
version: 14.0.0
description: >-
  Cross-language Multi-Tenant Telegram Bot Factory architecture (Rust 1.101, Go 1.26-1.27, Python 3.13/3.14, Node 22/24): 6-dimension sovereign isolation, bounded lease-pinned SQLite working sets vs 100K+ disk tenants, sqlite3_config(LOOKASIDE=0) + inode (dev,ino) fast-path, XChaCha20-Poly1305 AEAD vault + keyed HMAC routing, 0-RTT webhook delete, UDS/Nginx, MTProto receiver drop, rotating 15 MiB logger, live port probing, and heavy-command offloading.
license: MIT
---

# Hyperscale Multi-Tenant Telegram Bot Factory Architecture (Any Language)

End-to-end architectural contract for hosting thousands to 100,000+ registered tenant bots in Rust, Go, Python, or TypeScript/Node.js with zero cold-start latency and minimal RSS even when all tenants are active simultaneously.

## 1. Core Architectural Pillars
1. **Registered Tenants vs. Bounded Working Set:** Store 100K+ tenant configs on disk; keep open DB handles/contexts inside a **bounded lease-pinned LRU working set** computed via `validate_telegram_payload(mode="factory-budget", memAvailableMb=..., rlimitNofile=...)`.
2. **6-Dimension Sovereign Isolation:** `WHERE factory_id = ?1` on every control-plane query, explicit tenant capability passing paired with task/async-local scope (`tokio::task_local!` `.try_with()` + `spawn_scoped`, Go private-struct `context.WithValue`, Python `ContextVar` `set/reset`, Node `AsyncLocalStorage.run()`), zero cross-tenant authority, isolated telemetry, and silent `Entity Not Found`.
3. **Database-Per-Tenant SQLite Ultra-Low-RAM Spine:** Call `sqlite3_config(LOOKASIDE=13, 0, 0)`, `SMALL_MALLOC=27 (1)`, `MMAP_SIZE=22 (0, 0)` before first init; set `cache_size = -64`, `mmap_size = 0`, `temp_store = FILE`, `WAL` (never on NFS!), `BEGIN IMMEDIATE`, `PRAGMA optimize=0x10002`, advisory `soft_heap_limit`; skip DDL via `(st_dev, st_ino)` + `PRAGMA user_version` fast-path.
4. **AEAD Vault & Keyed HMAC Routing:** Encrypt tokens with `XChaCha20-Poly1305` (24-byte random nonce + tenant AAD) and derive webhook paths via separate-key domain-separated `HMAC-SHA-256`, always paired with constant-time `X-Telegram-Bot-Api-Secret-Token` and recursive outbound `/bot<id>:<secret>` redaction.
5. **All-Active Runtime Hygiene:** Ban per-tenant `DashMap::new()` (`RwLock<AHashMap>` + `OnceLock`); ONE cooperative event-gated central sweeper offloading `PRAGMA shrink_memory`/jemalloc/`malloc_trim` to blocking threads; drop MTProto `updates` receiver immediately in webhook mode; ship logs over a bounded channel to a dedicated `15 MiB` rotating thread; probe live OS ports + auto-migrate `AddrInUse` for dedicated MiniApp servers; cap Python `aiosqlite` strictly (1 OS thread/conn) and avoid blocking Node's event loop with `better-sqlite3`.

Query MCP `query_telegram_docs(topicId="/telegram/bot-factory-blueprint", query=...)` and `get_telegram_recipe(category="bot-factory", name=...)` for exact Rust/Go/Python/TypeScript/Nginx code. Full manual: [`bot_factory_architecture_blueprint.md`](../telegram-bot-api/references/bot_factory_architecture_blueprint.md).
