# Meta-Factory Observability, Online Tenant Backups, Key Rotation & Disaster Recovery

> **Scope:** Production SRE operations for running a Meta-Factory fleet at high density: strict telemetry isolation vs Meta-Fleet global observability, real OS/allocator metrics, transactionally safe SQLite WAL online backups (`VACUUM INTO` + Litestream), zero-downtime `KEK`/`DEK` envelope key rotation, self-healing health watchdogs, and rolling upgrades.

---

## 1. Strict Telemetry Boundary: Tenant Dashboard vs Meta-Fleet Dashboard (`TG-092`)

Never conflate **per-tenant operational statistics** with **platform-wide fleet telemetry**:

| Metric Category | Tenant Factory Panel / Mini App | Central Meta-Fleet Dashboard (System Operator Only) |
| :--- | :--- | :--- |
| **Active / Total Factories** | **FORBIDDEN** (hidden) | Allowed (`COUNT(*) FROM meta_factories`, active vs expired) |
| **Sub-Bots Count** | Strictly `WHERE factory_id = ?1` | Global `COUNT(*) FROM factory_tenants` + per-factory breakdown |
| **Groups & Users** | Strictly sub-bots owned by `factory_id` | Global rollup + top-N noisy-neighbor attribution |
| **Process RSS / Host CPU / Network** | **FORBIDDEN** (leaks host density & sibling load) | Real Linux `/proc/self/status` (`VmRSS`), `/proc/stat`, `/proc/net/dev` |
| **Synthetic Limits / Fake Numbers** | **FORBIDDEN** | **FORBIDDEN** — read strictly from OS, SQLite & runtime counters |
| **Audit Logs** | Strictly actions inside `factory_id` | Full `meta_factory_logs` + offboarding attestations |

### Mandatory Memory Unit Normalization & Real Linux Telemetry
- Read real process RSS directly from `/proc/self/status` (`VmRSS:` kB → MB), CPU delta from `/proc/stat`, and non-loopback network throughput (`rx + tx` bytes/s) from `/proc/net/dev` into a bounded ring buffer (`VecDeque` capacity `16` — zero unbounded time-series growth in RAM!).
- Normalize memory strings consistently everywhere: whenever `mb >= 1000.0`, display `format!("{:.2} GB", (mb / 1024.0).max(1.00))` instead of `1377.85 MB`.
- Protect the Meta-Fleet Admin API with:
  1. Constant-time credential verification (`constant_time_compare` / `subtle::ConstantTimeEq`).
  2. Per-IP brute-force lockout (`5` failed attempts → `15 min` `429 Too Many Requests`), with periodic stale-entry pruning + `shrink_to_fit` so spoofed-IP scanners cannot OOM the lockout map!
  3. Explicit `DefaultBodyLimit` (e.g. `20 MiB` for branding uploads; `2 MiB` for webhooks).

---

## 2. High-Signal Fleet Health & Noisy-Neighbor Forensics

Track these lightweight atomic counters (zero locks on hot paths) per `factory_id` and globally:

| Signal | Healthy Baseline | Alert Threshold | Root-Cause Action |
| :--- | :--- | :--- | :--- |
| **Hot Context LRU Evictions / min** | Near `0` | Rapid sustained churn | Increase `MAX_HOT_SUB_BOT_CONTEXTS` or split factories onto a second cell |
| **Per-Factory HTTP `429` Rate** | `< 0.5%` | `> 5%` sustained | Inspect offending bot's broadcast or uncoalesced callback panel edits |
| **Open File Descriptors (`/proc/self/fd`)** | `< 60%` of `RLIMIT_NOFILE` | `> 75%` | Check leaked SQLite handles, unclosed dedicated ports, or idle assistant sockets |
| **SQLite WAL Size (`*.db-wal`)** | `< 4 MB` | `> 32 MB` | Long-running read transaction blocking `PASSIVE` checkpoint; force `TRUNCATE` off-worker |
| **Webhook Handler Queue Wait** | `< 10 ms` | `> 200 ms` | Noisy neighbor saturating webhook lane; enforce per-factory concurrency cap |
| **Loopback `/webhook/health` Latency** | `< 5 ms` | `3` fails (purge) / `5` fails (exit) | Worker starvation or allocator fragmentation; watchdog self-heals |

---

## 3. Transactionally Safe Online Backups & Per-Tenant Export (`TG-098`)

### 3.1 Why Raw File Copy (`cp` / `fs::copy`) Corrupts Live SQLite WAL Databases
In WAL mode, live transactions live across **three coordinated files** (`.db`, `.db-wal`, `.db-shm`). Copying `.db` with `cp` or `std::fs::copy` while writers are active captures torn pages and mismatched WAL frames, producing silently corrupted backups (`database disk image is malformed`)!

### 3.2 Canonical Safe Backup Patterns
1. **Atomic Single-Transaction Snapshot (`VACUUM INTO` — Recommended for On-Demand Export & Cron):**
   ```sql
   VACUUM INTO '/var/backups/tenants/acme-studio/bot_1001_20261226.db';
   ```
   - Captures a **100% transactionally consistent, defragmented, standalone SQLite file** without modifying the live source DB or blocking concurrent readers.
   - Always execute on a dedicated blocking/maintenance worker (never on a Tokio async worker thread!), then **verify the backup read-only** before treating it as valid:
     ```bash
     sqlite3 -readonly /var/backups/.../snapshot.db "PRAGMA integrity_check;"
     ```
   - Compress with `zstd` (`-3` or `-6`) and upload to object storage under `s3://bucket/factories/{factory_id}/{date}/...`.
2. **SQLite Online Backup API (`sqlite3_backup_init` / `step` / `finish`):**
   - Ideal for huge databases (`> 500 MB`) where `VACUUM INTO` temp-disk overhead is undesirable; copies pages incrementally in small chunks (e.g. `100` pages with `5 ms` sleep between steps) to avoid starving live writers.
3. **Continuous Point-in-Time Recovery (PITR) via Litestream:**
   - Stream `platform.db` (Control Plane — highest blast radius!) and enterprise tenant `.db` files continuously to S3/R2 via Litestream (`litestream replicate` -> `litestream restore -timestamp ...`), enabling second-level point-in-time recovery AND zero-control-plane database branching for staging tests.

---

## 4. Zero-Downtime Envelope Key Rotation (`KEK` / `DEK`)

A Meta-Factory stores thousands of sensitive bot tokens (`meta_factories` + `factory_tenants`). Hardcoding a single static encryption key makes key rotation a high-risk stop-the-world migration. Use **2-Tier Envelope Encryption**:

```text
Root KEK (versioned: kek_v1, kek_v2 in KMS / Vault / HSM / Sealed Env)
  └── Wraps Per-Tenant DEK (dek_ciphertext, kek_version, dek_version stored per factory_id)
        └── Encrypts Bot Tokens (XChaCha20-Poly1305, 24-byte random nonce, AAD = "factory_id|bot_id|v1")
```

### Zero-Downtime Rotation Playbook
- **Rotating the Platform `KEK` (`v1` -> `v2`):**
  1. Load both `kek_v1` (decrypt-only) and `kek_v2` (default encrypt) into the keyring.
  2. Run an online background sweep over `factory_keys` (1 row per Tenant Factory — typically hundreds/thousands of tiny rows, NOT millions of tokens!): unwrap `DEK` under `kek_v1`, re-wrap under `kek_v2`, update `kek_version = 2`.
  3. Verify `SELECT COUNT(*) FROM factory_keys WHERE kek_version < 2 == 0`, then retire `kek_v1`.
- **Rotating a Single Tenant's `DEK` (Compromise or Compliance):**
  1. Generate `dek_v2` for that `factory_id`, wrap with active `KEK`.
  2. Re-encrypt ONLY that tenant's `meta_factories` and `factory_tenants` tokens under `dek_v2` with AAD `factory_id|tenant_id|v2`, then destroy `dek_v1`.
- **Instant Crypto-Shredding on Offboarding:** Destroying a tenant's `DEK` renders all historical encrypted token blobs in archived backups mathematically unrecoverable in `< 1 ms`!

---

## 5. Self-Healing Watchdog & Zero-Downtime Rolling Upgrades

1. **Loopback Liveness Watchdog:**
   - Probe `http://127.0.0.1:{bind_port}/webhook/health` every `20 s` (`connect_timeout = 2 s`, `timeout = 3 s`, `.no_proxy()`, `.http1_only()`).
   - On `3` consecutive failures: execute off-worker OS memory purge (`spawn_blocking(purge_memory_to_os)` -> `sqlite3_release_memory` + `jemalloc` arena decay + `malloc_trim`).
   - On `5` consecutive failures (unrecoverable runtime deadlock): log `CRITICAL` and call `std::process::exit(1)` so `systemd` (`Restart=always`, `RestartSec=1s`) brings a clean process online within seconds.
2. **Atomic Binary Swap & Zero-Dropped-Webhook Restart:**
   - Never `cargo clean` or overwrite an executing binary in-place; build to a staging path, atomically `mv` into place, and restart via `systemd`.
   - Because Nginx sets `proxy_intercept_errors off;` on `/webhook/`, any brief `1–2 s` restart returns raw `502 Bad Gateway` to Telegram, which automatically buffers and redelivers every single update across all factories and sub-bots with **zero message loss**!
   - On startup, hydrate `META_FACTORY_ROUTES` + `SUB_BOT_ROUTES` via keyset pagination (`< 50 ms`), re-bind all active dedicated MiniApp listeners (with automatic `AddrInUse` port migration), and pre-warm hot active bots behind a bounded `Semaphore`.
