# Rust API Design, Idioms & Type-Driven Safety

Grounded in the official Rust API Guidelines (`rust-lang.github.io/api-guidelines`) and Microsoft Pragmatic Rust Guidelines.

## 1. Naming & Conversion Semantics

- **Casing (`C-CASE`):** `UpperCamelCase` for types/traits/variants (`HttpServer`, `JsonParser`, `BotId` — treat acronyms as single words, never `HTTPServer` or `JSONParser`); `snake_case` for functions/modules/vars; `SCREAMING_SNAKE_CASE` for constants/statics.
- **Conversion Prefixes (`C-CONV`):**
  | Prefix | Cost | Signature | Example |
  | :--- | :--- | :--- | :--- |
  | `as_` | Free (borrow -> borrow) | `(&self) -> &U` | `as_bytes(&self) -> &[u8]` |
  | `to_` | Allocates/computes (borrow -> owned) | `(&self) -> U` | `to_string(&self) -> String` |
  | `into_` | Consumes ownership (owned -> owned) | `(self) -> U` | `into_inner(self) -> T` |
- **Getters (`C-GETTER`):** Omit `get_` on direct accessors (`user.id()`, `session.expires_at()`). Reserve `get_` for fallible or parameterized lookups (`map.get(&k) -> Option<&V>`). Suffix mutable accessors with `_mut`.
- **Iterators (`C-ITER`):** `iter(&self)` -> `Iter`, `iter_mut(&mut self)` -> `IterMut`, `into_iter(self)` -> `IntoIter`.

## 2. Common Traits & Ergonomic Borrowing

- **Always derive `Debug`** on every public type (`missing_debug_implementations = "warn"`).
- Derive `Clone`, `Copy` (when small & bitwise-copyable), `PartialEq`, `Eq`, `Hash`, `Default` wherever semantically valid.
- **Separate `Display` vs `Debug`:** `Display` is for user-facing output; `Debug` is for developer diagnostics (never use `Debug` output as DB keys or wire formats; redact secrets in custom `Debug` impls).
- **Accept Slices, Not Borrowed Containers (`C-BORROW`):**
  - `&str` instead of `&String`
  - `&[T]` instead of `&Vec<T>`
  - `&Path` or `impl AsRef<Path>` instead of `&PathBuf`
- **Implement `From<T>`, Never `Into<U>` directly (`C-FROM-NOT-INTO`):** Blanket `impl<T, U> Into<U> for T where U: From<T>` gives both automatically.

## 3. Type-Driven Safety: Make Invalid States Unrepresentable

### Domain Newtypes (`C-NEWTYPE`)
Prevent accidental argument swaps between same-primitive identifiers:

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct TenantId(pub i64);

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct UserId(pub i64);
```

### Enum State Machines Over Bag-of-Options
```rust
// GOOD: Impossible to hold an active token while unauthenticated
#[derive(Debug, Clone)]
pub enum AuthState {
    Anonymous { failed_attempts: u32 },
    Authenticated { token: secrecy::SecretString, expires_at_unix: u64 },
}
```

### Typestate Pattern for Compile-Time Protocol Enforcement
Encode lifecycle transitions in zero-sized phantom type markers so invalid sequences (e.g., sending before handshake or committing twice) fail at compile time with zero runtime cost.

### Consuming Builder with `#[must_use]` (`C-BUILDER`)
```rust
#[derive(Debug, Default)]
pub struct ClientConfigBuilder {
    connect_timeout_ms: Option<u64>,
    max_retries: Option<u8>,
}

impl ClientConfigBuilder {
    #[must_use]
    pub const fn connect_timeout_ms(mut self, ms: u64) -> Self {
        self.connect_timeout_ms = Some(ms);
        self
    }

    #[must_use]
    pub const fn max_retries(mut self, retries: u8) -> Self {
        self.max_retries = Some(retries);
        self
    }

    pub fn build(self) -> Result<ClientConfig, ConfigError> {
        let connect_timeout_ms = self.connect_timeout_ms.unwrap_or(5_000);
        if connect_timeout_ms == 0 {
            return Err(ConfigError::ZeroTimeout);
        }
        Ok(ClientConfig {
            connect_timeout_ms,
            max_retries: self.max_retries.unwrap_or(3),
        })
    }
}
```

## 4. Predictability & Forward Compatibility

- **No `Deref` Abuse (`C-OPERATOR`):** Never implement `Deref`/`DerefMut` to fake OOP inheritance; reserve it strictly for smart pointers and RAII guards.
- **Pure Nouns vs Mutating Verbs:** `len()`, `is_empty()`, `capacity()` must be pure and side-effect-free. Side-effecting or I/O methods must be explicit verb phrases (`flush_buffer()`, `sync_to_disk()`).
- **Forward Compatibility (`#[non_exhaustive]`):** Mark public structs and error/event enums that may grow in minor versions with `#[non_exhaustive]`.
- **Sealed Traits (`C-SEALED`):** Prevent external crates from breaking invariants by extending an internal trait:
  ```rust
  mod private {
      pub trait Sealed {}
  }
  pub trait CodecFrame: private::Sealed {
      fn encode(&self, out: &mut bytes::BytesMut);
  }
  ```
- **Documentation (`C-DOC`):** Document `# Errors`, `# Panics`, `# Safety` (mandatory on `unsafe fn`), and runnable `# Examples` doctests (combined into one binary automatically in Edition 2024).
