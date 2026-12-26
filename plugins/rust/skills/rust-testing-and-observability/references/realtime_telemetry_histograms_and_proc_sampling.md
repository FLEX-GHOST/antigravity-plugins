# Real-Time Lock-Free Telemetry, Latency Histograms & Zero-Bloat `/proc` Sampling

Production blueprint for authentic, zero-overhead, real-time server telemetry in Rust (`Axum 0.8+`, `Tokio 1.48–1.55+`, Linux procfs). Grounded in verified Rust observability engineering (`HdrHistogram` concurrent/dual-recorder, power-of-two atomic ring buffers, cache-aligned sliding windows, and direct Linux `/proc` delta sampling).

---

## 1. Zero-Fake-Telemetry Law (Non-Negotiable)

Never ship placeholder or fabricated telemetry from a Rust backend or admin API:
1. **Ban hardcoded latency/SLA literals** (`min_latency_ms: 0.38`, `avg_latency_ms: 2.85`, `< 1ms`, `99.9%`). Every latency and success-rate field must derive from live measured requests.
2. **Ban synthetic flat-line backfills & fake waveforms.** Never duplicate a single initial sample `N` times backward (`for i in (0..12).rev() { deque.push_back(sample); }`) and never synthesize `sin`/`cos` jitter when history is short. If a daemon just started and has 1–2 real samples, return 1–2 real samples.
3. **Ban magic non-zero fallback constants on zero delta.** When CPU ticks, network bytes, or request count did not advance between samples, report genuine `0.0` (never default to `1.6%` CPU or `35.0 KB/s`).
4. **Initialize `START_TIME` at server boot**, never lazily on the first `/stats` request (otherwise process uptime resets to `0s` when an operator first opens the dashboard).

---

## 2. Lock-Free Latency Architecture Matrix

Choose the exact recorder matching your throughput, memory budget, and percentile freshness requirements:

| Pattern | Hot-Path Cost | Memory Footprint | Percentile Freshness | Best Fit |
| :--- | :--- | :--- | :--- | :--- |
| **Power-of-Two `AtomicU64` Ring + Lazy Stack Sort** (`256`–`2048` slots) | 1 `fetch_add(Relaxed)` + 1 `store(Relaxed)` (~15–20 ns, zero locks) | `2–16 KiB` static BSS | **Exact** microsecond `min/avg/p50/p95/p99/max` of latest `N` requests | Live dashboards, admin `/stats` endpoints, immediate load-shift visibility |
| **Fixed-Bucket / HdrHistogram (`concurrent-writes`)** | 1 atomic bucket `fetch_add(Relaxed)` (~51 ns p99 at 3 sig-figs) | Fixed by value range (e.g. `24`–`20k` `AtomicU64`), independent of sample count | Cumulative (or interval when paired with Dual-Recorder) | High-volume Prometheus/OTLP export, lifetime SLO tracking |
| **Dual-Recorder ("Record Hot, Read Cold")** | Same as `concurrent-writes` (producers never block) | `2×` histogram buffers + `AtomicUsize` active index | Exact per-interval snapshot (single drainer flips active index & drains cold side) | Scheduled metric reporters (15s–60s scrape intervals) |
| **Per-Second Cache-Aligned Ring (`#[repr(align(128))]`)** | Thread-private stage flush once per second | `WINDOW_SECS × Slot` (`128B`-aligned to prevent false sharing) | Exact trailing `30s`/`60s`/`90s` time windows | Multi-core >100k RPS edge proxies |

### Production Pattern: Hybrid Atomic Ring + 24-Bucket Histogram (Zero Locks, 2.3 KiB BSS)

Combining a `256`-slot `AtomicU64` recent ring with a `24`-bucket piecewise-logarithmic `AtomicU64` histogram and monotonic request counters provides **both** exact real-time quantiles AND lifetime throughput/histogram coverage with zero heap allocations:

```rust
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

pub const LATENCY_BUCKET_BOUNDS_US: [u64; 24] = [
    100, 250, 500, 1_000, 2_000, 3_500, 5_000, 7_500, 10_000, 15_000, 25_000, 40_000,
    60_000, 100_000, 150_000, 250_000, 400_000, 650_000, 1_000_000, 1_500_000, 2_500_000,
    5_000_000, 10_000_000, u64::MAX,
];

const RECENT_RING_CAP: usize = 256; // Power of two for `& (CAP - 1)` mask

#[derive(Debug, Clone, Copy, Default, serde::Serialize)]
pub struct HttpLatencySnapshot {
    pub min_ms: f64,
    pub avg_ms: f64,
    pub p50_ms: f64,
    pub p95_ms: f64,
    pub p99_ms: f64,
    pub max_ms: f64,
    pub sample_count: u64,
    pub total_requests: u64,
    pub ok_requests: u64,
    pub success_rate_pct: f64,
}

pub struct HttpLatencyRecorder {
    requests_total: AtomicU64,
    requests_ok: AtomicU64,
    latency_sum_us: AtomicU64,
    latency_count: AtomicU64,
    latency_min_us: AtomicU64,
    latency_max_us: AtomicU64,
    buckets: [AtomicU64; 24],
    recent_us: [AtomicU64; RECENT_RING_CAP],
    recent_cursor: AtomicU64,
}

impl HttpLatencyRecorder {
    pub const fn new() -> Self {
        Self {
            requests_total: AtomicU64::new(0),
            requests_ok: AtomicU64::new(0),
            latency_sum_us: AtomicU64::new(0),
            latency_count: AtomicU64::new(0),
            latency_min_us: AtomicU64::new(u64::MAX),
            latency_max_us: AtomicU64::new(0),
            buckets: [const { AtomicU64::new(0) }; 24],
            recent_us: [const { AtomicU64::new(0) }; RECENT_RING_CAP],
            recent_cursor: AtomicU64::new(0),
        }
    }

    pub fn record(&self, duration: Duration, ok: bool) {
        let us = duration.as_micros().clamp(1, u64::MAX as u128) as u64;
        self.requests_total.fetch_add(1, Ordering::Relaxed);
        if ok {
            self.requests_ok.fetch_add(1, Ordering::Relaxed);
        }
        self.latency_sum_us.fetch_add(us, Ordering::Relaxed);
        self.latency_count.fetch_add(1, Ordering::Relaxed);
        self.latency_min_us.fetch_min(us, Ordering::Relaxed);
        self.latency_max_us.fetch_max(us, Ordering::Relaxed);

        let idx = LATENCY_BUCKET_BOUNDS_US.partition_point(|&b| b < us).min(23);
        self.buckets[idx].fetch_add(1, Ordering::Relaxed);

        let slot = (self.recent_cursor.fetch_add(1, Ordering::Relaxed) as usize)
            & (RECENT_RING_CAP - 1);
        self.recent_us[slot].store(us, Ordering::Relaxed);
    }

    pub fn total_requests(&self) -> u64 {
        self.requests_total.load(Ordering::Relaxed)
    }

    pub fn snapshot(&self) -> HttpLatencySnapshot {
        let total = self.requests_total.load(Ordering::Relaxed);
        let ok = self.requests_ok.load(Ordering::Relaxed);
        let success_rate_pct = if total > 0 {
            ((ok as f64 / total as f64) * 100.0).clamp(0.0, 100.0)
        } else {
            100.0
        };

        let active = (self.recent_cursor.load(Ordering::Relaxed) as usize).min(RECENT_RING_CAP);
        let mut buf = [0u64; RECENT_RING_CAP];
        let mut len = 0usize;
        let mut sum_us = 0u128;

        for slot in self.recent_us.iter().take(active) {
            let v = slot.load(Ordering::Relaxed);
            if v > 0 {
                buf[len] = v;
                sum_us += v as u128;
                len += 1;
            }
        }
        if len == 0 {
            return HttpLatencySnapshot {
                total_requests: total,
                ok_requests: ok,
                success_rate_pct: (success_rate_pct * 100.0).round() / 100.0,
                ..HttpLatencySnapshot::default()
            };
        }

        let filled = &mut buf[..len];
        filled.sort_unstable();
        let pct = |p: usize| filled[((len - 1) * p) / 100] as f64 / 1000.0;
        let r2 = |v: f64| (v * 100.0).round() / 100.0;

        HttpLatencySnapshot {
            min_ms: r2(filled[0] as f64 / 1000.0),
            avg_ms: r2((sum_us as f64 / len as f64) / 1000.0),
            p50_ms: r2(pct(50)),
            p95_ms: r2(pct(95)),
            p99_ms: r2(pct(99)),
            max_ms: r2(filled[len - 1] as f64 / 1000.0),
            sample_count: self.latency_count.load(Ordering::Relaxed),
            total_requests: total,
            ok_requests: ok,
            success_rate_pct: r2(success_rate_pct),
        }
    }
}
```

---

## 3. Axum `0.8` Telemetry Middleware (SRE Availability Semantics)

Wrap the top-level router with `axum::middleware::from_fn`:
- **Exclude internal self-probes** (`/health`, `/webhook/health`, `/metrics`) so liveness checks never distort traffic latency or artificially inflate `requests_per_min`.
- **SRE Availability Rule:** Count `!response.status().is_server_error()` (`< 500`) as healthy; client errors (`401`/`404`) are NOT server downtime.

```rust
async fn track_http_telemetry(
    request: axum::extract::Request,
    next: axum::middleware::Next,
) -> axum::response::Response {
    if matches!(request.uri().path(), "/health" | "/webhook/health" | "/metrics") {
        return next.run(request).await;
    }
    let started = std::time::Instant::now();
    let response = next.run(request).await;
    let ok = !response.status().is_server_error();
    HTTP_METRICS.record(started.elapsed(), ok);
    response
}
```

---

## 4. Zero-Bloat Linux `/proc` Background Sampling (Off Async Workers!)

### Why Direct `/proc` Delta Sampling Beats `sysinfo::System::refresh_all()`
- **`sysinfo` Trap (`all-smi` issue `#428`):** Calling `refresh_all()` / `refresh_processes()` on Linux walks `/proc/<pid>` across the entire host process table, blocks async workers, allocates large maps, and can inflate CPU% up to `5×` on unrefreshed PIDs due to global interval mismatch.
- **Direct `/proc` Sampling:** Zero extra crates, `< 100 µs` off-worker via `tokio::task::spawn_blocking`, exact monotonic deltas, zero heap churn.

### Authoritative Linux `/proc` Sources
1. **Host CPU% Delta (`/proc/stat` line 0 `cpu ...`):**
   - `busy = user + nice + system + irq + softirq + steal`
   - `total = busy + idle + iowait`
   - `cpu_pct = if diff_total > 0 { (diff_busy as f64 / diff_total as f64) * 100.0 } else { 0.0 }`
2. **Process-Only CPU% Delta (`/proc/self/stat`):**
   - Always split via **`stat.rsplit(')').next()`** (never split from the front—process `comm` names can contain spaces or parentheses!).
   - 0-based indices after `)`: `11 = utime`, `12 = stime`, `19 = starttime`, `21 = rss` (pages × `sysconf(_SC_PAGESIZE)`).
3. **Process Resident Memory (`/proc/self/status` → `VmRSS:`) & Host RAM (`/proc/meminfo` → `MemTotal:`):**
   - Format telemetry consistently: `if mb >= 1000.0 { format!("{:.2} GB", (mb / 1024.0).max(1.00)) } else { format!("{:.2} MB", mb) }`.
4. **Network Throughput (`/proc/net/dev`):**
   - Skip the 2 header lines and skip loopback (`lo:`); sum `rx_bytes` (col 1) + `tx_bytes` (col 9); divide byte delta by `1024.0 * elapsed_secs` for exact `KB/s`.

### Two-Sample Real Bootstrap + Bounded Ring Buffer (`VecDeque`)

1. Initialize `START_TIME.get_or_init(Instant::now)` at server boot.
2. Spawn **one** process-wide sampler (`AtomicBool::swap(true, AcqRel)` guard).
3. Capture baseline `(proc0, reqs0)` via `spawn_blocking`, wait `1s` for the first real delta sample, then sample every `15s` with `MissedTickBehavior::Skip` into a bounded `RwLock<VecDeque<SystemMetricPoint>>` (`capacity = 48`).
4. Never call `std::fs::read_to_string("/proc/...")` directly on a Tokio worker inside an `async fn` handler; always offload via `tokio::task::spawn_blocking`.
