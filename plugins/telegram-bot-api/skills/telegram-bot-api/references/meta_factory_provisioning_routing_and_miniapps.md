# Meta-Factory Live Tenant Provisioning, Dynamic Routing, White-Label Branding & Scoped Mini Apps

> **Scope:** Zero-downtime lifecycle engineering for onboarding and offboarding Tenant Factories at runtime, multiplexing 3 tiers of Telegram webhooks safely behind Nginx/Cloudflare, delivering white-label Mini Apps (path-based, dedicated port with `AddrInUse` migration, or Cloudflare for SaaS Custom Hostnames), and zero-duplication `Arc<BrandingSnapshot>` inheritance.

---

## 1. Zero-Downtime Live Tenant Factory Provisioning (8-Step Atomic Flow)

Provisioning a brand-new Tenant Factory MUST require **zero binary restarts, zero Nginx downtime, and zero impact on existing tenants**:

1. **Validate & Normalize Inputs:**
   - Call `GET https://api.telegram.org/bot<TOKEN>/getMe` with a strict `5 s` timeout; reject invalid tokens immediately (`400 Bad Request`).
   - Derive/validate `factory_id` strictly against `^[a-z0-9][a-z0-9_-]{1,47}$` (never allow path separators, `..`, or overwriting the protected system `primary` factory).
   - Ensure `bot_token` is not already bound to another factory or sub-bot (`UNIQUE` token hash check).
2. **Provision Confined Filesystem Tree:**
   - Create `factories/{factory_id}/data/` and `factories/{factory_id}/sub_bots/` inside an OS-confined root handle.
   - Fetch the factory bot's profile avatar via `getUserProfilePhotos(limit=1)` → `getFile` and persist `data/factory_avatar.jpg` + `data/factory_avatar.uid` (`file_unique_id` sidecar to skip future redundant fetches).
3. **Envelope-Encrypt Secrets at Rest:**
   - Wrap the factory `bot_token` with the tenant's Data Encryption Key (`DEK`, wrapped by the platform `KEK`) using `XChaCha20-Poly1305` or `AES-256-GCM` with **`factory_id` bound as AAD** so ciphertext cannot be transplanted across tenant rows.
4. **Allocate Mini App Endpoint:**
   - Path-based canonical URL: `https://{public_domain}/app/{factory_id}/` (works instantly with zero DNS/TLS delay!).
   - Optional Dedicated Port (for legacy/direct preview): allocate next port from a bounded range (e.g. `8100..9999`) by probing live socket availability via `TcpListener::bind` (`TG-097`), persisting `miniapp_port`, and spawning an isolated router holding a `oneshot::Sender<()>` shutdown handle in `ACTIVE_FACTORY_LISTENERS`.
   - Optional Custom Reseller Domain (`panel.reseller.com`): register via Cloudflare for SaaS Custom Hostnames API (Section 4).
5. **Persist Control-Plane Record & Immutable Audit Row:**
   - Insert into `meta_factories` + `meta_factory_logs(action='created')` inside a single `BEGIN IMMEDIATE` transaction.
   - Write an atomic tenant `factories/{factory_id}/config.yaml` (using safe YAML double-quote escaping to prevent YAML injection!).
6. **Warm In-Memory Routing & Branding Cache:**
   - Compute keyed HMAC route hash `token_hash = HMAC_SHA256(routing_key, bot_token)[..16]` (never expose raw bot tokens in webhook URLs or Nginx access logs!).
   - Insert `CachedMetaFactoryRoute` (holding `Arc<BrandingSnapshot>`, `is_active`, `free_bots_enabled`, `token_hash`) into `META_FACTORY_ROUTES` and register `token_hash -> factory_id` in `TOKEN_HASH_MAP`.
   - Record activation watermark (`record_factory_activation(factory_id)`) so stale pre-onboarding queued updates are dropped cleanly.
7. **Register Telegram Webhook, Menu Button & Commands Asynchronously:**
   - `setWebhook(url="https://{domain}/webhook/{token_hash}", secret_token=SHARED_SECRET, allowed_updates=[..., "managed_bot", "chat_member", "my_chat_member"])`
   - `setChatMenuButton(menu_button={ type: "web_app", text: "Open", web_app: { url: miniapp_url } })`
   - `setMyCommands(...)`
8. **Return Provisioning Receipt:** Return `{ factory_id, bot_username, instant_install_url, miniapp_url, subscription_expires_at }` immediately without waiting for slow secondary tasks.

---

## 2. Three-Tier Webhook Multiplexer & Edge Ingress Architecture

A single `/webhook/{token_hash}` endpoint dispatches all three tiers with zero database hits on the hot path:

```text
Telegram Edge -> Cloudflare (AS62041/AS44907 bypass) -> Nginx (proxy_intercept_errors off)
  -> 16 Internal Unix Domain Sockets (/run/factory/node_01..16.sock) + SO_REUSEPORT
  -> Axum/Go/Node Router:
       Stage 1: Constant-time X-Telegram-Bot-Api-Secret-Token verify (401 before JSON parse!)
       Stage 2: O(1) lookup token_hash in TOKEN_HASH_MAP (negative-cached 404/200 for unknown hashes)
       Stage 3: Resolve tier:
                ├── Tier 0/1 (Meta/Tenant Factory Bot): check factory is_active && !expired -> dispatch factory handler
                └── Tier 2 (Sub-Bot): check parent factory is_active && sub-bot status == "running" -> dispatch sub-bot handler
       Stage 4: Separate Semaphores:
                ├── Webhook Lane (high priority, never starved by dashboard traffic)
                └── Panel / MiniApp Lane (e.g. PANEL_CONCURRENCY_LIMIT = 256 -> fast 503 load shed)
```

### Mandatory Edge & Proxy Invariants
- **Never Turn 5xx into 200 OK HTML on `/webhook/`:** Set `proxy_intercept_errors off;` and explicit `error_page 502 =502 @webhook_502;` inside `location /webhook/` even when the site uses branded HTML error pages for `/app/` or `/`.
- **Safe Automated Nginx Reloads:** Whenever auto-updating Nginx blocks, ALWAYS test via `nginx -t` and roll back to the previous file buffer atomically if `nginx -t` exits non-zero before running `systemctl reload nginx`.
- **Hot Token Rotation for a Tenant Factory:** When a reseller rotates their factory bot token via the Meta-Factory dashboard: validate new token with `getMe` → unregister old `token_hash` & call `deleteWebhook(drop_pending_updates=true)` on old token → register new `token_hash` & call `setWebhook` on new token → update DB & invalidate `active_factory_contexts` + `META_FACTORY_ROUTES` atomically.

---

## 3. White-Label Dynamic Branding Cascade (`Arc<BrandingSnapshot>`)

Never hardcode brand names, support channels, or URLs inside bot handlers (`TG-095`), and never clone branding strings into every sub-bot `AppContext` or run `fs::read_to_string("config.yaml")` per message!

### 3-Level Branding Resolution Order
1. **Level 3 (Highest Precedence — Paid Sub-Bot Custom Rights):** Optional per-bot override in `factory_bot_custom_rights` (`enabled = 1`), allowing a paid bot owner to customize button labels/channels/photos within their tenant factory's rules.
2. **Level 2 (Tenant Factory White-Label Identity):** `Arc<BrandingSnapshot>` stored once per Tenant Factory inside `META_FACTORY_ROUTES` (`source_name`, `source_channel`, `source_btn_name`, `updates_channel`, `updates_btn_name`, `buy_bot_url`, `buy_bot_btn_name`, `source_dev`, `source_photo`, `yt_btn_name`, `yt_btn_url`, `instant_install_url`). Every sub-bot belonging to `factory_id` shares the exact same `Arc` pointer (8 bytes per sub-bot, 0 heap duplication!).
3. **Level 1 (Platform Primary Defaults):** Root platform `config.yaml` used strictly by the primary factory.

### Atomic Branding Cache Invalidation
When any branding field changes via the Meta-Factory API or Tenant Settings:
1. Update `meta_factories` (and sync `config.yaml` if primary factory).
2. Rebuild and atomically replace `Arc<BrandingSnapshot>` in `META_FACTORY_ROUTES`.
3. Evict `active_factory_contexts.remove(factory_id)`.
4. Clear cached Telegram photo `file_id`s for that `factory_id` (`clear_source_photo_file_id_cache(factory_id)`) and invalidate the Mini App identity cache (`invalidate_factory_identity_cache(factory_id)`).

---

## 4. Scoped Mini App Architecture, Custom Domains & Fast Auth

### 4.1 Choosing the Right Multi-Tenant Mini App Routing Strategy
| Strategy | URL Shape | Scaling Ceiling | Best Use Case |
| :--- | :--- | :--- | :--- |
| **Path-Scoped Single Origin (Default)** | `https://platform.example/app/{factory_id}/` | **100,000+ factories** (1 port, 1 TLS cert) | Instant zero-DNS onboarding for every reseller |
| **Wildcard Subdomain** | `https://{factory_id}.platform.example/` | **100,000+ factories** (1 wildcard cert `*.platform.example`) | Clean per-tenant origin isolation (prevents `localStorage`/cookie sharing across factories!) |
| **Cloudflare for SaaS Custom Hostnames** | `https://panel.reseller-brand.com/` | **10,000+ custom domains** (automated DV TLS via API) | True agency white-label with reseller's own domain |
| **Dedicated Port Listener (`AddrInUse` Auto-Migration)** | `http://host:{allocated_port}/` | Bounded by port range (`~500–2,000` max; `TG-097`) | Direct isolated preview or legacy non-TLS staging |

> **Origin Isolation Warning:** Under Telegram Mini Apps' July 2026 same-origin model, hosting multiple tenants under different paths on the same origin shares browser `localStorage` unless keys are prefixed by `factory_id` or tenants are separated onto subdomains (`{factory_id}.platform.example`). Prefer **Wildcard Subdomains** or **Cloudflare Custom Hostnames** for high-security reseller isolation!

### 4.2 Cloudflare for SaaS Custom Hostname Lifecycle
1. Reseller adds `panel.reseller.com` (CNAME -> `fallback.platform.example`).
2. Control plane calls Cloudflare v4 API `POST /zones/{zone_id}/custom_hostnames` (HTTP DCV for apex/subdomains, TXT DCV for wildcards).
3. Origin serves exact `ownership_verification_http.http_body` at `http_url` (`200 OK`) for zero-downtime migration before DNS cutover.
4. Origin middleware maps `Host` header -> `factory_id` via an in-memory cache (`CUSTOM_HOST_MAP`), injecting verified `x-factory-id`.
5. **Mandatory cleanup on domain removal or tenant offboarding:** Immediately call `DELETE /zones/{zone_id}/custom_hostnames/{id}` so orphaned TLS certificates and routing rules never linger!

### 4.3 Scoped Mini App Auth & Active-Tenant Gate
1. **Active-Tenant Middleware First:** Before executing any `/app-api/*` handler, verify `factory_id` exists, `is_active == true`, and (`plan_tier == "lifetime" || subscription_expires_at > now`). Suspended or unknown factories return **silent `404 Not Found`** (zero existence leak!).
2. **Zero-Allocation Prepared `initData` Verification:** Parse URL parameters, hex `hash`, `auth_date` (`<= 86,400 s`), and `user` JSON **once** (`PreparedInitData`), verify `HMAC_SHA256(HMAC_SHA256("WebAppData", factory_bot_token), data_check_string)` strictly against the resolved `factory_id`'s token, and cache verified `(factory_id, sha256(init_data)) -> (VerifiedUser, expires_at)` capped at `min(now + 300s, auth_date + 86400s)` with bounded capacity (`8,192` entries).
3. **Never Trust Client-Supplied `factory_id` Without Token Binding:** A user presenting valid `initData` signed by Factory A's bot token MUST NEVER pass authentication when targeting Factory B's `/app-api/*` routes! Always bind the cached verification key to `(factory_id, init_data_digest)`.

---

## 5. Graceful Dedicated Listener Lifecycle & `AddrInUse` Recovery
If supporting dedicated per-factory TCP ports:
- Bound ports strictly inside a dedicated non-ephemeral range (e.g. `8100..9999`, excluding the primary port and OS `ip_local_port_range`).
- Track every listener in `ACTIVE_FACTORY_LISTENERS: Map<factory_id, (u16, oneshot::Sender<()>)>`.
- On `ErrorKind::AddrInUse` during boot or port edit, automatically probe the next free port via `TcpListener::bind`, persist the migrated port to `meta_factories.miniapp_port`, and retry bind cleanly.
- On factory suspension, deletion, or port change, fire the `oneshot::Sender<()>` to drain and release the socket immediately — never leak orphan listeners!
