# Linux `io_uring`, Thread-per-Core vs Tokio Work-Stealing & Container Caveats

Evidence-backed architectural guide (verified against 2025–2026 production migrations such as Apache Iggy, Seastar/ScyllaDB/Redpanda, and Rust `compio` / `monoio` / `tokio` runtimes) for choosing between Tokio's multi-threaded work-stealing executor and completion-based `io_uring` thread-per-core runtimes.

---

## 1. Why `epoll` + Tokio `spawn_blocking` Hits a Ceiling on Disk/NVMe Workloads

Tokio follows Rust's poll-based readiness model (`epoll` on Linux):
- **Network sockets:** `epoll` accurately notifies readiness; Tokio work-stealing scales cleanly to hundreds of thousands of connections with automatic load balancing across cores.
- **Regular files & block devices (NVMe/ext4/XFS):** The Linux kernel treats regular file descriptors as **always ready** in `epoll` — calling `read()`/`write()` blocks the OS thread on page-cache locks or disk I/O!
- To avoid freezing async workers, `tokio::fs` dispatches every file operation onto Tokio's blocking thread pool (default cap `512` threads). Under high-IOPS storage, log brokers, or media pipelines, thread-pool queueing, cross-core task migrations, L1/L2 cache invalidations, and syscall overhead become the dominant latency bottleneck.

---

## 2. Completion-Based `io_uring` & Thread-per-Core (Shared-Nothing) Architecture

`io_uring` replaces readiness notifications with **true kernel-driven asynchronous completion** via two lock-free ring buffers shared between user space and kernel:
1. **Submission Queue (SQ):** User space submits I/O operations (`read`, `write`, `accept`, `send`, `fsync`, `openat2`) tagged with a `usize` `user_data` cookie.
2. **Completion Queue (CQ):** The kernel completes operations asynchronously (including `O_DIRECT` NVMe block I/O) and posts completion entries; the runtime wakes the matching future by `user_data`.

Paired with a **Thread-per-Core (Shared-Nothing)** topology:
- Pin **1 OS thread per physical CPU core** (`core_affinity`), partitioning connections/partitions/files to a deterministic owning shard (**work steering** instead of work stealing).
- Eliminate cross-core locks (`Rc`/`RefCell` local state instead of `Arc<Mutex<T>>`), maximizing CPU cache locality and eliminating MESI cache-line bouncing.
- Communicate across cores strictly via bounded lock-free SPSC/MPSC rings.

---

## 3. Decision Matrix: Tokio Work-Stealing vs `io_uring` Thread-per-Core

| Workload Dimension | Choose **Tokio Work-Stealing** (`tokio`) | Choose **Thread-per-Core `io_uring`** (`compio` / `monoio`) |
| :--- | :--- | :--- |
| **Typical Microservice / HTTP / gRPC / Bot API** | **Default Winner** — rich ecosystem (`axum`, `tonic`, `reqwest`, `sqlx`), automatic load balancing for uneven request costs | Overkill — uneven handlers stall a pinned shard; limited third-party crate compatibility |
| **High-IOPS Storage / Log Broker / Proxy / Cache** | Hits `spawn_blocking` 512-thread pool ceiling and cross-core cache thrashing | **Winner** — true async file I/O, zero thread-pool bounce, deterministic p99.9 tail latency |
| **Cross-Platform / Restricted Containers** | Works everywhere (Linux, macOS, Windows, default Docker/K8s seccomp) | Requires Linux `>= 5.10` (`>= 6.1` recommended) + explicit seccomp allowlist |
| **Buffer Ownership & Cancellation** | Standard borrowed `&mut [u8]` slices (`AsyncRead`/`AsyncWrite`) | **Owned buffers only (`'static`)** — kernel holds DMA pointer until CQ completes |

---

## 4. Critical Production Pitfalls of `io_uring` in Rust

1. **Buffer Lifetime & Cancellation Soundness (WHY Borrowed Buffers Are Unsound):**
   - In poll-based Tokio, dropping a future cancels the read immediately because no kernel pointer survives past `poll()`.
   - In `io_uring`, once an SQE is submitted with a buffer pointer, the **kernel writes to that memory asynchronously even if the Rust `Future` is dropped**! Dropping a stack-borrowed `&mut [u8]` would cause silent kernel **use-after-free memory corruption**.
   - **Rule:** Completion-based runtimes (`compio`, `monoio`, `tokio-uring`) MUST pass **owned heap buffers** (`Vec<u8>`, `BytesMut`, registered fixed buffers) into the kernel and return ownership alongside the completion `(BufResult<usize, B>)`. On drop/cancel, the runtime MUST retain the buffer until the CQE (or `IORING_OP_ASYNC_CANCEL` CQE) arrives.
2. **Docker / Kubernetes Default Seccomp Blocks `io_uring` (`EPERM`):**
   - Container runtimes (Docker, containerd, GKE, EKS) historically blocked `io_uring_setup`, `io_uring_enter`, and `io_uring_register` in their default seccomp profiles due to historical kernel CVEs.
   - Verify target kernel & seccomp profile before shipping an `io_uring`-only binary — or use `compio` (which transparently falls back to polling/IOCP/kqueue when configured) or keep Tokio for standard containerized services.
3. **Never Enable `IORING_SETUP_SQPOLL` Blindly in Shared Containers:**
   - `SQPOLL` spawns a kernel polling thread that burns 100% of a CPU core until `sq_thread_idle` expires, fighting Kubernetes `CPUQuota` limits and starving sibling pods. Reserve `SQPOLL` strictly for dedicated bare-metal cores with explicit CPU pinning.
4. **Preventing Tokio Blocking-Pool Starvation Without Switching Runtimes:**
   - In Tokio services, keep `tokio::fs` bounded behind an explicit `Arc<Semaphore>` (`acquire_owned()`) and buffered via `BufReader`/`BufWriter` (batching syscalls) so a burst of file I/O never saturates the 512-thread blocking pool or stalls DNS/blocking tasks.
   - Always name Tokio worker threads (`.thread_name("app-worker")`) so `perf`, `top -H`, and flamegraphs distinguish async workers from blocking pool threads immediately.
