---
name: telegram-meta-factory-platform
version: 17.0.0
description: >-
  Complete 3-Tier Telegram Meta-Factory ("Factory of Factories") white-label SaaS platform architecture (Meta-Factory -> Sovereign Tenant Factories -> Sub-Bots -> Chats/Users): Control-Plane + Per-Bot SQLite WAL Data-Plane, 6-dimension sovereign isolation, strict non-transitive RBAC & time-boxed support impersonation, zero-downtime live tenant provisioning & Managed Bots hybrid, 3-tier webhook multiplexing (UDS/SO_REUSEPORT/Cloudflare Custom Hostnames/AddrInUse port migration), Arc<BrandingSnapshot> cascade, smart add-on entitlement retention across renewals, noisy-neighbor fair-share lanes, instant kill-switch vs GDPR tombstone cascading offboarding, isolated vs Meta-Fleet telemetry, VACUUM INTO/Litestream online backups, and zero-downtime KEK/DEK envelope key rotation.
license: MIT
---

# Telegram Meta-Factory ("Factory of Factories") 3-Tier White-Label SaaS Standard

Use this skill whenever designing, building, scaling, or auditing a **Meta-Factory ("Factory of Factories")** — a multi-tier Telegram SaaS platform where a central control plane spawns and governs autonomous white-label **Tenant Bot Factories**, each of which independently creates and manages thousands of **Sub-Bots**.

## 1. Zero-Guesswork Offline MCP Lookup
- `query_telegram_docs(topicId="/telegram/meta-factory-architecture", query="3-tier control plane data plane 6-dimension isolation Managed Bots cell sharding")`
- `query_telegram_docs(topicId="/telegram/meta-factory-provisioning", query="live provisioning Arc BrandingSnapshot Cloudflare custom hostnames initData AddrInUse")`
- `query_telegram_docs(topicId="/telegram/meta-factory-governance", query="non-transitive RBAC smart renewal music_allowed noisy neighbor kill-switch tombstone offboarding")`
- `query_telegram_docs(topicId="/telegram/meta-factory-observability", query="VACUUM INTO Litestream KEK DEK key rotation telemetry isolation watchdog")`
- `lookup_telegram_spec(kind="meta-factory-specs")`
- `get_telegram_recipe(name="meta-factory", category="meta-factory")`
- `validate_telegram_payload(mode="meta-factory-capacity", factories=100, botsPerFactory=200, memAvailableMb=4096)`

## 2. Non-Negotiable Meta-Factory Platform Laws (`TG-089..TG-098`)
1. **Control-Plane + Per-Bot SQLite Data-Plane Split (`TG-089`):** Keep control-plane tables (`meta_factories`, `factory_tenants`, `factory_admins_scoped`, `factory_paid_subscriptions`, `factory_scoped_settings`, `factory_bot_custom_rights`, `meta_factory_logs`) strictly scoped with `WHERE factory_id = ?1` on EVERY query; isolate every sub-bot's operational data in `factories/{factory_id}/sub_bots/{bot_id}/bot.db` (SQLite WAL). Warm route maps on boot via **keyset pagination** (`LIMIT 500`, zero `OFFSET`), leaving idle sub-bot DBs unopened (`0` FDs).
2. **Strict Non-Transitive Hierarchical RBAC (`TG-090`):** Meta-Platform Operators and Primary Factory Owners MUST NEVER receive automatic `is_sudo = true` inside a Tenant Factory's sub-bots. Cross-tenant resource probes return **silent `404 Entity Not Found`**. Any platform support access requires an explicit, time-boxed, dual-actor-logged `impersonation_grant`. Protect the primary system factory against accidental suspension/deletion (`403`).
3. **OS-Confined Tenant Paths (`TG-091`):** Validate `factory_id` slugs strictly against `^[a-z0-9][a-z0-9_-]{1,47}$` and open tenant roots exclusively via capability handles (`cap-std` / `os.Root`).
4. **Zero-Downtime Live Onboarding, Branding & Scoped Mini Apps (`TG-095`, `TG-097`):** Provision new factories live (validate `getMe` → confine dirs → envelope-encrypt token with `factory_id` AAD → insert DB & route hash → register `setWebhook`/`setChatMenuButton` + `instant_install_url` for Managed Bots). Share branding via one immutable `Arc<BrandingSnapshot>` per `factory_id` (3-tier override: Primary → Factory → Paid Bot Custom Rights; zero hardcoded brands). Prefer path-scoped or wildcard/Cloudflare Custom Hostname Mini Apps over unbounded port allocation; bind every Mini App `initData` check to `(factory_id, init_data_digest)` behind an active-tenant gate.
5. **Smart Add-On Retention Across Renewals (`TG-094`):** Persist durable add-on capability grants (e.g. `music_allowed`) on the permanent `factory_tenants` record, evaluate `is_paid_active && music_allowed == 1` at runtime, and NEVER wipe or blindly enable add-ons during subscription expiry or renewal. Route expiry notifications strictly to `(bot_owner, parent_factory_owner)`.
6. **Kill-Switch Suspension vs Zero-Orphan Hard Offboarding (`TG-093`, `TG-096`):**
   - Soft suspend: flip atomic route gate → stop child bots → evict hot contexts → unregister HMAC hashes & call `deleteWebhook(drop_pending_updates=true)` → keep DB/disk for 1-click renewal.
   - Hard offboard: write tombstone → optional `VACUUM INTO` export → atomic DB cascade → retain platform-level `organization.offboard` audit attestation → `deleteWebhook` for all child bots + factory bot → delete Cloudflare Custom Hostname → `rm -rf factories/{factory_id}/` → crypto-shred tenant DEK.
7. **Isolated Telemetry, Safe Online Backups & Key Rotation (`TG-092`, `TG-098`):** Never show process RSS or global fleet totals inside a Tenant Factory dashboard (reserve host `/proc` metrics & global totals strictly for the Meta-Fleet Dashboard, formatting `>= 1000.0 MB -> X.XX GB`). Never `cp`/`fs::copy` live SQLite WAL files — use **`VACUUM INTO`** (verified read-only via `PRAGMA integrity_check`) or Litestream PITR, and rotate `KEK`/`DEK` envelopes online without stopping traffic.
