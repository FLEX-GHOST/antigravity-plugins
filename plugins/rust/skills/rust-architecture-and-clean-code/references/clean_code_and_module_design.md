# Clean Code, Functional Core & Modern Rust Module Design

Writing Rust that senior and junior engineers alike can read top-to-bottom without fighting the borrow checker or chasing 12 levels of indirection.

## 1. Functional Core, Imperative Shell

Push all side effects (DB queries, HTTP calls, `Utc::now()`, `Uuid::now_v7()`, logging, random numbers) to the **thin async shell**; keep all business rules, pricing math, permissions, and state transitions inside **pure, synchronous functions**:

```rust
// PURE FUNCTIONAL CORE: no async, no DB, no clock, no mocks needed in tests!
pub fn apply_discount(
    order: &DraftOrder,
    coupon: &Coupon,
    now: Timestamp,
) -> Result<PricedOrder, PricingError> {
    if coupon.is_expired(now) {
        return Err(PricingError::CouponExpired);
    }
    let discount = coupon.compute_discount(order.subtotal())?;
    let total = order.subtotal().checked_sub(discount).ok_or(PricingError::Underflow)?;
    Ok(order.with_total(total))
}

// THIN IMPERATIVE SHELL: gathers inputs, invokes pure core, persists result.
pub async fn apply_coupon_use_case(
    repo: &impl OrderRepo,
    clock: &impl Clock,
    order_id: OrderId,
    code: CouponCode,
) -> Result<PricedOrder, AppError> {
    let (order, coupon) = tokio::try_join!(
        repo.load_draft(order_id),
        repo.load_coupon(&code),
    )?;
    let priced = apply_discount(&order, &coupon, clock.now())?;
    repo.save_priced(&priced).await?;
    Ok(priced)
}
```

- **Why this scales teams:** Pure core functions need **zero mocks, zero Tokio runtime, and zero Docker containers** to test exhaustively — unit tests run in < 5ms and prove 100% of business edge cases!

## 2. Parse, Don't Validate

Never validate a raw `String` at an endpoint and pass the same unverified `String` down through 5 layers (forcing every layer to re-check `if email.is_empty()`). Parse raw wire input into a **validated newtype** once at the boundary:

```rust
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct NonEmptyEmail(String);

impl NonEmptyEmail {
    pub fn parse(raw: &str) -> Result<Self, ValidationError> {
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed.len() > 254 || !trimmed.contains('@') {
            return Err(ValidationError::InvalidEmail);
        }
        Ok(Self(trimmed.to_ascii_lowercase()))
    }

    #[must_use]
    pub fn as_str(&self) -> &str {
        &self.0
    }
}
```
Notice the inner `String` field is **private** (`0` is not `pub`) — it is mathematically impossible for any downstream code to hold an invalid `NonEmptyEmail`!

## 3. Modern Module Structure, Encapsulation & Readability

1. **Modern `foo.rs` + `foo/` Layout (Edition 2018/2024):** Prefer `src/orders.rs` + `src/orders/pricing.rs` over legacy `src/orders/mod.rs` (eliminates 20 identical `mod.rs` tabs in editors). Pick one style and keep the entire workspace consistent.
2. **Minimal Visibility by Default:** Keep fields and helpers private; widen only to `pub(super)` or `pub(crate)` when siblings need access; expose strictly intentional contracts via `pub` re-exports in `lib.rs`.
3. **Ban Junk-Drawer Modules:** Never create `utils.rs`, `helpers.rs`, `common.rs`, or `misc.rs`. Co-locate small helpers with the domain module that uses them; a tiny bit of duplication beats a tangled cross-domain dependency.
4. **Left-Aligned Happy Path (Guard Clauses):** Invert negative conditions and return early via `?` or `return Err(...)` so nesting depth stays **<= 3**. Leverage Edition 2024 `let` chains (`if let Some(a) = x && let Ok(b) = y`) and `let ... else { return ...; }`!
5. **Reader Locality & Function Cohesion:** Keep files focused (~150–350 lines) and functions short (~25–50 lines) with one clear responsibility. Don't split a linear 30-line flow into 6 single-use helper functions scattered across 3 files just to hit an arbitrary line count.
6. **Comments Explain *Why*, Never *What*:** Write comments strictly for non-obvious invariants, protocol quirks, lock orderings, and `// SAFETY:` proofs — never echo syntax (`// increment counter`).
