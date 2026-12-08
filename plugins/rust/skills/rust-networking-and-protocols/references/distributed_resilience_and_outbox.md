# Distributed Resilience: Retry Budgets, Circuit Breakers, Idempotency & Outbox

Grounded in Google SRE overload engineering, AWS exponential backoff & jitter analysis, and production Rust transactional outbox systems.

## 1. Preventing Metastatic Retry Storms (Google SRE Standard)

Naive retries turn brief latency blips into sustained cluster-wide outages:
- **Combinatorial Amplification:** If layers A -> B -> C each retry 3 times (4 attempts), one failing DB query generates $4^3 = 64$ backend attempts! **Retry ONLY at the layer immediately above the rejecting hop**, and propagate a non-retryable overload code upward.
- **Layered Retry Guardrails:**
  1. **Per-Request Cap:** Maximum `3` attempts (`<= 2` retries), strictly honoring the **caller's remaining deadline** (`if deadline_remaining < min_attempt_budget { return Err(...); }`).
  2. **Per-Client 10% Retry Budget:** Track recent total requests vs retries in a sliding token bucket; allow a retry **only** if retries stay below **10%** of total traffic (reduces worst-case load amplification from `3.0x` down to `1.1x`!).
  3. **Full Jitter Backoff:** Never sleep fixed exponential delays (synchronized thundering herd). Use AWS **Full Jitter**:
     $$\text{sleep} = \text{rand}\big(0,\ \min(\text{cap},\ \text{base} \cdot 2^{\text{attempt}})\big)$$
  4. **Strict Error Classification:** Retry **only** transient transport/502/503/504 errors — NEVER retry `400`, `401`, `403`, `404`, `413`, or `422`.

## 2. Circuit Breakers, Bulkheads & AIMD Adaptive Concurrency

- **Circuit Breaker (Closed -> Open -> Half-Open):** Protects callers from burning threads/sockets against a genuinely down dependency. Tune minimum request volume (avoid false trips on low-QPS routes where 2/3 errors is noise), open cooldown duration, and bounded Half-Open probe count — and explicitly define the degraded fallback when open.
- **Bulkheads:** Isolate per-dependency concurrency limits (`Arc<Semaphore>` per upstream service) so one degraded third-party webhook cannot exhaust connections/tasks for core payment or auth paths.
- **Little's Law & AIMD Adaptive Concurrency:**
  $$\text{concurrency } L = \text{throughput } \lambda \times \text{latency } W$$
  Fixed concurrency limits convert overload into fast, predictable `503` load-shedding instead of unbounded queue growth. With AIMD (`L = L + α` on healthy low-latency ticks; `L = L * β` on overload signals `503`/timeout), **decrease at most once per measurement window** (never on every failing request, which collapses `L` by $0.5^N$!) and never decrease on client `4xx` errors.

## 3. Idempotency Keys (Safe Write Retries)

A network timeout leaves server state **unknown**. Retrying `POST /charges` without an idempotency key double-charges the customer!
- Mint a deterministic or `UUIDv7` `Idempotency-Key` **before** the first attempt and reuse the exact same key on every retry.
- On the server, persist `(idempotency_key, request_hash, status, response_body)` in a `UNIQUE`-constrained table inside the same DB transaction as the mutation:
  - Same key + same payload hash -> replay stored response without re-executing side effects.
  - Same key + **different** payload hash -> fail closed with `422 Unprocessable Entity` / `409 Conflict`.

## 4. Transactional Outbox Pattern (Durable Async Messaging)

Never do `db.commit()` followed by `broker.publish()` — a process crash between the two permanently loses the event (dual-write bug!).

### Canonical Outbox Invariants
1. **Atomic Append:** Write domain state + outbox row (carrying a pre-minted `UUIDv7` `event_id` with `INSERT ... ON CONFLICT DO NOTHING`) inside the **same database transaction**.
2. **Confirmed Broker Publish:** The relay marks an outbox row dispatched **only after** broker durability confirmation (`acks=all` in Kafka, publisher confirms in RabbitMQ, JetStream `PubAck` in NATS) — never merely after writing to a socket buffer!
3. **Concurrent Multi-Instance Relay:** On PostgreSQL, claim batches with `SELECT ... FROM outbox WHERE status = 'pending' AND next_retry_at <= now() ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED`.
4. **Three Failure Buckets (Do Not Conflate!):**
   | Bucket | Examples | Action |
   | :--- | :--- | :--- |
   | **Permanent** | `413 Payload Too Large`, schema rejected, unauthorized topic | Dead-letter on **1st failure** (don't head-of-line block the aggregate!). |
   | **Transient** | Connection refused, timeout, broker failover, `429` | Exponential backoff + full jitter over a **time window** (e.g., 24h from **first failure**, NOT from insert time!). |
   | **Unexplained** | Unclassified error / SDK panic | Small bounded retry count (`3`), then park/dead-letter with full diagnostic error type. |
5. **Park, Never Silently Drop:** Exhausted outbox events park visibly (`status = 'parked'` / `dead_letter`) for operator inspection and replay.
6. **Idempotent Consumer Inbox:** At-least-once delivery means duplicates *will* happen (crash between broker confirm and `mark_dispatched`). Every consumer must deduplicate on `UNIQUE(event_id)` inside its own transaction.
