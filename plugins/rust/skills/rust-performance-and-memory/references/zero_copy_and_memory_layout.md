# Zero-Copy Hot Paths & Cache-Friendly Memory Layout

## 1. Zero-Copy Network & Buffer Reuse

- **`bytes::Bytes` & `BytesMut`:** Use for HTTP/webhook bodies, protocol frames, and streaming chunks. Cloning or `.slice(..)` on `Bytes` is an atomic refcount increment + pointer offset with zero heap copies.
- **`Cow<'a, str>`:** Return `Cow::Borrowed` on the fast path and allocate `Cow::Owned` only when escaping or normalization is actually needed.
- **Avoid `format!()` in Hot Loops:** Reuse a preallocated scratch buffer with `std::fmt::Write`, or use `core::fmt::NumBuffer` + `format_into` (Rust 1.98+/1.100) for stack-only integer formatting:
  ```rust
  use std::fmt::{NumBuffer, Write};

  let mut key_buf = String::with_capacity(64);
  let mut num_buf = NumBuffer::new();
  for id in ids {
      key_buf.clear();
      let id_str = id.format_into(&mut num_buf);
      let _ = write!(&mut key_buf, "tenant:{tenant_id}:{id_str}");
      lookup(&key_buf);
  }
  ```
- **Small Stack Collections:** Use `smallvec::SmallVec<[T; N]>` or `arrayvec::ArrayVec<T, N>` when collections usually hold <= $N$ items.
- **Read-Only Immutable Slices:** Store `Box<[T]>` instead of `Vec<T>` for fixed-length buffers after construction (saves 8 bytes `capacity` per instance across millions of cached records).
- **Zero Large Media in RAM:** Never keep raw audio/video/image `Vec<u8>` buffers inside long-lived structs or caches — stream to per-job temporary disk files and pass `PathBuf`.

## 2. Struct Field Ordering & Alignment Padding

While `#[repr(Rust)]` allows the compiler to reorder struct fields automatically, explicit descending alignment ordering prevents silent padding surprises in `#[repr(C)]` FFI structs and makes memory footprint obvious during review:

```rust
// Explicit descending alignment (8 -> 4 -> 2 -> 1 bytes)
#[repr(C)]
#[derive(Debug, Clone, Copy)]
pub struct CompactRecord {
    pub tenant_id: i64,    // 8 bytes
    pub updated_at: u64,   // 8 bytes
    pub flags: u32,        // 4 bytes
    pub retry_count: u16,  // 2 bytes
    pub is_active: bool,   // 1 byte (+ 1 byte padding = 24 bytes total)
}
```

Use compile-time size assertions on hot structs and enums so PRs never silently regress memory footprint:
```rust
const _: () = assert!(std::mem::size_of::<CompactRecord>() == 24);
```

## 3. Compact Enum Footprint (`large_enum_variant`)

An enum occupies `size_of(largest_variant) + discriminant + padding`. Whenever one rare variant carries a large payload (> 64 bytes), wrap that variant in `Box<T>`:

```rust
pub enum DispatchAction {
    Ack,
    Skip,
    ProcessPayload(Box<LargePayload>),
}
```
