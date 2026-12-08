# Distributed Resilience: Retry Budgets, Circuit Breakers, Idempotency & Outbox

Grounded in Google SRE overload engineering, AWS exponential backoff & jitter analysis, and production Go distributed systems.

## 1. Preventing Metastatic Retry Storms (Google SRE Rules)

1. **Single-Hop Retries Only:** Retrying at 3 stacked layers (3 retries = 4 attempts each) creates $4^3 = 64\times$ backend amplification during an outage. Retry **only** at the layer directly calling the failing hop; return a distinct non-retryable overload error upward.
2. **Per-Request Cap + Caller Deadline Check:** Cap at `<= 3` total attempts and **check `ctx.Err()` directly** before retrying — remember `http.Client.Timeout` wraps `context.DeadlineExceeded`, so testing `errors.Is(err, context.DeadlineExceeded)` alone cannot distinguish "one attempt timed out" from "overall caller budget exhausted"!
3. **10% Client Retry Budget:** Track total requests vs retries over a sliding window; permit a retry only while `retries / requests < 0.10` (caps worst-case traffic amplification at `1.1x` instead of `3.0x`).
4. **Full Jitter Backoff (`math/rand/v2`):**
   ```go
   backoff := min(maxBackoff, baseBackoff<<attempt)
   delay := rand.N(backoff) // Full Jitter: uniform [0, backoff)
   t := time.NewTimer(delay)
   select {
   case <-t.C:
   case <-ctx.Done():
       t.Stop()
       return ctx.Err()
   }
   ```
5. **Drain/Close Response Body Before Retrying 5xx:** Always `io.Copy(io.Discard, io.LimitReader(resp.Body, 4096)); resp.Body.Close()` and rebuild a fresh `bytes.NewReader(payload)` on every retry attempt! Never retry `4xx` client errors.

## 2. Circuit Breakers, Bulkheads & AIMD Adaptive Concurrency

- **Circuit Breaker (`sony/gobreaker/v2`):** Closed -> Open -> Half-Open. Always set a `ReadyToTrip` minimum request count (e.g., `counts.Requests >= 20 && failureRatio >= 0.5`) so low-QPS jitter never false-trips the breaker, and define an explicit degraded fallback.
- **Bulkheads:** Isolate per-dependency concurrency via bounded semaphores (`chan struct{}` or `golang.org/x/sync/semaphore`) so one slow third-party API cannot starve the entire process.
- **Little's Law & AIMD Concurrency Control:**
  $$L = \lambda \cdot W \quad (\text{concurrency} = \text{throughput} \times \text{latency})$$
  Enforce explicit in-flight admission limits that fail fast with `503 Service Unavailable` rather than letting queues grow without bound. When using AIMD (`L += α` on healthy low-latency ticks; `L *= β` on `503`/timeout), decrease **at most once per measurement window** (never per failed request) and never decrease on client `4xx` errors.

## 3. Idempotency Keys & Transactional Outbox

- **Idempotency Keys:** Generate a deterministic or `UUIDv7` `Idempotency-Key` before attempt 1 and pass it on every retry. Store `(idempotency_key, request_sha256, status_code, response_body)` in a `UNIQUE`-indexed table inside the **same DB transaction** as the business write; reject key reuse with a mismatched payload hash (`422`/`409`).
- **Transactional Outbox (Zero Dual-Write Loss):**
  1. Insert the domain change AND the outbox event row (with pre-minted `UUIDv7` `event_id`) inside **one atomic DB transaction**.
  2. Relay workers claim pending rows via `SELECT ... FROM outbox WHERE status = 'pending' AND next_retry_at <= NOW() ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED` (PostgreSQL) or single-writer SQLite poll.
  3. Mark dispatched **only after broker durability ACK** (Kafka `acks=all`, NATS JetStream `PubAck`, RabbitMQ publisher confirm).
  4. **Separate 3 Failure Buckets:**
     - **Permanent** (`413`, invalid schema, unauthorized) -> dead-letter on **1st failure**.
     - **Transient** (timeout, refused, throttled) -> jittered backoff over a **time window** (e.g., 24h from **first failure**, NOT insert timestamp!).
     - **Unexplained** -> bounded count (`3`), then park/dead-letter visibly for operator replay (never silently drop!).
  5. **Idempotent Consumer Inbox:** Deduplicate incoming events on `UNIQUE(event_id)` in the consumer's transaction because at-least-once delivery guarantees duplicates on crash between broker ACK and `mark_dispatched`.
