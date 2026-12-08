# Telegram Stars (`XTR`) Payments, 10-Second `pre_checkout_query` SLA, Idempotency & Refunds

Exa-verified financial integrity architecture grounded directly in `core.telegram.org/bots/payments-stars` and `core.telegram.org/bots/api`.

---

## 1. Exact Telegram Stars (`XTR`) Protocol Rules

1. **Mandatory Fields for Digital Goods (`sendInvoice` & `createInvoiceLink`):**
   - `currency`: MUST be `"XTR"` for all digital goods and services inside Telegram.
   - `provider_token`: MUST be **empty string `""`** (or omitted) for Stars — `provider_token` is exclusively for fiat/physical goods!
   - `prices`: MUST contain **EXACTLY ONE** `LabeledPrice` item for Stars (`[{"label": "Pro Plan (30d)", "amount": 250}]`). Passing 0 or `>= 2` price items fails validation!
   - `payload`: Bot-defined internal order identifier (`1–128` bytes UTF-8, NOT shown to user) — encode a compact, deterministic order ID or UUID so `pre_checkout_query` and `successful_payment` correlate unambiguously.
2. **Two-Phase Checkout State Machine:**
   ```text
   1. Bot sends invoice (sendInvoice / createInvoiceLink, currency="XTR", prices.len()==1)
          │
          ▼
   2. User taps Pay ──► Telegram sends Update.pre_checkout_query
          │              [HARD 10-SECOND SLA! P0 LANE ONLY!]
          ▼
   3. Bot validates stock/eligibility/price & calls answerPreCheckoutQuery(ok=true|false)
          │              ⚠️ NEVER DELIVER GOODS HERE — PAYMENT IS NOT CONFIRMED YET!
          ▼
   4. Telegram charges Stars ──► Telegram sends Message.successful_payment
          │
          ▼
   5. Bot inserts `telegram_payment_charge_id` (UNIQUE) + grants entitlement in ONE DB TX
          │              (Idempotent! Duplicate webhook deliveries safely no-op!)
          ▼
   6. Send receipt/confirmation & store `telegram_payment_charge_id` permanently for refunds!
   ```

---

## 2. Hard Invariants That Prevent Financial Bugs & Double-Credits

### 2.1 `pre_checkout_query` 10-Second Hard SLA (Zero-Delay `P0` Lane)
- Telegram automatically **cancels the transaction** if `answerPreCheckoutQuery` does not arrive within **10 seconds**.
- **Architectural Mandates:**
  - Route `pre_checkout_query` exclusively through your **`P0` Interactive Semaphore** (never behind group message queues, broadcasts, or per-chat 20/min GCRA buckets!).
  - **Exempt `pre_checkout_query`** from any webhook Message Age Gate!
  - If rejecting (`ok: false`), ALWAYS supply a clear, user-friendly `error_message` explaining why (e.g., `"This plan is no longer available"` or `"Order already fulfilled"`).
  - **NEVER fulfill orders inside `pre_checkout_query`!** Official Telegram warning: *"simply answering a `pre_checkout_query` does not guarantee a successful order or payment."*

### 2.2 Multi-Use / Group / Channel / Inline Invoice Replay Defense
- Official Telegram behavior: an invoice sent in a 1:1 private chat with the bot transforms into a **Receipt** after payment; an invoice sent in a **group, channel, or via inline mode keeps its Pay button active** and can be tapped again by the same user or other users!
- **Defense:**
  1. For single-use orders, track order status (`pending | paid | expired`) in your DB; in `pre_checkout_query`, reject with `ok: false` if the order is already `paid` or `expired` (or if `total_amount` / `currency` does not match your server-side SKU price!).
  2. Never trust client-supplied price or SKU claims — verify `pre_checkout_query.currency == "XTR"` and `pre_checkout_query.total_amount == expected_stars` against your database record.

### 2.3 Atomic Idempotent Fulfillment Ledger (`telegram_payment_charge_id`)

Webhooks provide **at-least-once** delivery (a network blip after your DB commits causes Telegram to retry the exact same `successful_payment` update). Make fulfillment **strictly idempotent** inside a single ACID transaction:

```sql
CREATE TABLE star_payments (
    telegram_payment_charge_id TEXT PRIMARY KEY,
    user_id                    BIGINT      NOT NULL,
    invoice_payload            TEXT        NOT NULL,
    total_amount_xtr           INT         NOT NULL,
    status                     TEXT        NOT NULL DEFAULT 'fulfilled', -- fulfilled | refunded
    created_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    refunded_at                TIMESTAMPTZ
);
```

```sql
-- Inside ONE BEGIN IMMEDIATE / Postgres transaction:
INSERT INTO star_payments (telegram_payment_charge_id, user_id, invoice_payload, total_amount_xtr)
VALUES ($1, $2, $3, $4)
ON CONFLICT (telegram_payment_charge_id) DO NOTHING
RETURNING telegram_payment_charge_id;
-- Grant credits / activate subscription ONLY IF RETURNING yielded 1 row!
```

---

## 3. Refunds, Star Subscriptions & Outage Recovery

- **Issuing Refunds (`refundStarPayment`):** Requires the exact `(user_id, telegram_payment_charge_id)` stored from `successful_payment`. Guard refund handlers with a `WHERE status = 'fulfilled'` state transition so concurrent admin clicks cannot double-trigger side effects; mark `status = 'refunded'` and revoke entitlement atomically.
- **Reconciliation (`getStarTransactions`):** Periodically reconcile local `star_payments` against `getStarTransactions(offset, limit)` to catch any orphaned payments or external refund events (such as `refunded_payment` service messages).
- **Recurring Star Subscriptions:** Use `createInvoiceLink` with `subscription_period: 2592000` (30 days) for recurring Star subscriptions; handle renewal `successful_payment` (`is_recurring`, `is_first_recurring`, `subscription_expiration_date`) idempotently on each charge's unique `telegram_payment_charge_id`, and allow cancellation/reactivation via `editUserStarSubscription(user_id, telegram_payment_charge_id, is_canceled)`.
- **Outage Recovery:** Telegram retains undelivered `successful_payment` updates for up to **24 hours** during webhook outages. Because your fulfillment transaction keys strictly on `telegram_payment_charge_id` and skips any message age gate for payment updates (`message.successful_payment` MUST be exempt from age drops!), delayed payments recover automatically with zero lost revenue!
