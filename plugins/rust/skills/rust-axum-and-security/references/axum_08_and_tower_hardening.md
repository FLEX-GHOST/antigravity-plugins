# Axum 0.8+, Tower-HTTP & Slowloris Hardening

Verified against `axum 0.8.9`, `axum-server 0.8.0`, `hyper 1.11.1`, and `tower-http 0.6/0.7`.

## 1. Axum 0.8+ Routing & Extractor Order

- **Path Capture Syntax:** Use `/{id}` and `/{*path}`. Legacy 0.7 `/:id` and `/*path` **panic at startup** (`without_v07_checks()` does not restore 0.7 syntax).
- **Extractor Order:** Every `FromRequestParts` extractor (`State`, `HeaderMap`, `Path`, `Query`, custom auth extractors) **must** appear before the single final body-consuming `FromRequest` extractor (`Json`, `String`, `Bytes`, `Multipart`).

## 2. Three Independent Upload Budgets

Axum's `DefaultBodyLimit` defaults to **2 MiB** on `Json`, `Bytes`, and `Multipart`. Never blindly call `DefaultBodyLimit::disable()` globally:

1. **Outer Hard Cap:** Wrap the router in `tower_http::limit::RequestBodyLimitLayer::new(max_request_bytes)`.
2. **Route-Scoped Limit:** Override `DefaultBodyLimit::max(route_bytes)` strictly on dedicated upload routes (never globally).
3. **Per-Field Streaming Cap:** Read `Multipart` fields incrementally via `field.chunk().await` counting cumulative bytes — **NEVER** call `field.bytes().await` before enforcing size limits!

```rust
use axum::extract::Multipart;
use tokio::io::AsyncWriteExt;

const MAX_FIELD_BYTES: usize = 25 * 1024 * 1024; // 25 MiB

pub async fn stream_upload(mut multipart: Multipart) -> Result<(), ApiError> {
    while let Some(mut field) = multipart.next_field().await.map_err(ApiError::Multipart)? {
        let mut total: usize = 0;
        let mut file = create_per_job_temp_file().await?;
        while let Some(chunk) = field.chunk().await.map_err(ApiError::Multipart)? {
            total = total.checked_add(chunk.len()).ok_or(ApiError::PayloadTooLarge)?;
            if total > MAX_FIELD_BYTES {
                return Err(ApiError::PayloadTooLarge);
            }
            file.write_all(&chunk).await.map_err(ApiError::Io)?;
        }
        file.flush().await.map_err(ApiError::Io)?;
    }
    Ok(())
}
```

## 3. Timeouts, Concurrency, Slowloris & CORS

- **Tower-HTTP Version Parity:**
  - `tower-http 0.6.6`: `TimeoutLayer::new(dur)`
  - `tower-http 0.7.1+`: `TimeoutLayer::with_status_code(StatusCode::REQUEST_TIMEOUT, dur)` + body deadline layers.
  - If using fallible `tower::timeout::TimeoutLayer`, wrap it in `axum::error_handling::HandleErrorLayer`.
- **Slowloris Defense (Direct Internet Exposure):** Bare `axum::serve` does not enforce an HTTP/1 `header_read_timeout`. Either terminate behind a hardened reverse proxy (Nginx/Envoy/Cloudflare) or configure `hyper_util::server::conn::auto::Builder` / `http1::Builder::header_read_timeout(...)` with `TokioTimer::new()` and cap HTTP/2 `max_concurrent_streams` + `Semaphore`-capped connections.
- **Bounded Load Shedding:** Pair `tower::limit::ConcurrencyLimitLayer::new(max_in_flight)` with `tower::load_shed::LoadShedLayer` + `HandleErrorLayer` returning `503 Service Unavailable` under overload.
- **CORS Panic Trap:** **NEVER** combine `CorsLayer::new().allow_credentials(true)` with `tower_http::cors::Any` for origin, method, or header — `tower-http` panics at service construction! Always pass explicit allowlists:
  ```rust
  use axum::http::{header, HeaderValue, Method};
  use tower_http::cors::CorsLayer;

  let cors = CorsLayer::new()
      .allow_origin(["https://app.example.com".parse::<HeaderValue>()?])
      .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE])
      .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE])
      .allow_credentials(true);
  ```
- **TLS Termination (`axum-server 0.8+`):** Use `axum-server` with `features = ["tls-rustls"]` and `axum_server::Handle::graceful_shutdown(Some(drain_dur))`.
