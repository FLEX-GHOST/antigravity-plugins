# WebSockets in Go: `coder/websocket` vs 1M-Connection Epoll Architecture

## 1. Library Selection by Connection Scale

| Target Scale | Recommended Library | Architecture & RAM Footprint |
| :--- | :--- | :--- |
| **1 – 100K concurrent sockets** | **`github.com/coder/websocket`** *(formerly `nhooyr.io/websocket`)* | Idiomatic, zero dependencies, first-class `context.Context`, concurrent-write safe, zero-alloc reads/writes, Autobahn-verified, ~10–16 KiB/conn. |
| **250K – 1M+ concurrent sockets** | **`github.com/gobwas/ws`** + Linux `epoll` reactor | Zero-alloc raw-socket upgrade + shared worker pool (no permanent 2 goroutines + 8 KiB stacks per idle socket): **~2.9 GB RAM at 1M conns** vs ~14.8 GB at 250K with standard `net/http` goroutine-per-conn! |

Avoid unmaintained/legacy patterns with missing context cancellation; if maintaining existing `gorilla/websocket`, enforce the strict single-writer goroutine invariant (`gorilla` panics on concurrent `WriteMessage`).

## 2. Production `coder/websocket` Client Hub Architecture

Every real-time WebSocket hub must enforce five invariants:
1. **Strict Origin Check & Auth:** Never blindly set `InsecureSkipVerify: true` in `AcceptOptions` on cookie-authenticated endpoints; pass explicit `OriginPatterns`.
2. **Inbound Payload Cap:** Call `conn.SetReadLimit(64 << 10)` immediately after accept (prevents OOM from 100 MiB frames!).
3. **Single-Writer Bounded Outbound Queue + Slow-Consumer Eviction:** Never write directly to 10,000 sockets inside a broadcast loop! Give each client a bounded channel (`make(chan []byte, 64)`) drained by a writer goroutine with per-write context deadlines (`5s`). If the channel is full, **evict the slow client immediately** (or coalesce latest-only state):
   ```go
   func (c *Client) TrySend(payload []byte) bool {
       select {
       case c.out <- payload:
           return true
       default:
           c.kickSlowConsumer() // bounded memory guaranteed
           return false
       }
   }
   ```
4. **Liveness Ping/Pong Heartbeats:** Run a periodic `time.NewTicker(25 * time.Second)` sending `conn.Ping(pingCtx)` with a `10 * time.Second` timeout — `coder/websocket`'s `Ping` blocks until the matching `Pong` arrives or `pingCtx` expires!
5. **Graceful Drain:** On server shutdown (`ctx.Done()`), send `conn.Close(websocket.StatusGoingAway, "server shutting down")` across active clients under a bounded drain window.

## 3. Scaling Beyond 250K Sockets (Linux + Epoll Checklist)

When engineering a 500K–1M+ connection Go gateway (`gobwas/ws` + `unix.EpollWait` / `gnet` / `cloudwego/netpoll`):
- Raise OS file descriptor limits (`LimitNOFILE=1048576` in systemd, `fs.nr_open`, `fs.file-max`).
- Tune Linux kernel TCP memory & port tables (`net.core.somaxconn`, `net.ipv4.tcp_max_syn_backlog`, `net.ipv4.tcp_rmem`/`tcp_wmem` minimal 4 KiB floor for idle sockets, `net.ipv4.ip_local_port_range` for load generators).
- Share serialized broadcast buffers (`[]byte` treated as immutable after publish) across all connections; pool scratch I/O buffers via `sync.Pool` with capacity caps.
- Shard the hub map into e.g. 64 buckets (`[64]struct { sync.RWMutex; conns map[ConnID]*Client }`) to eliminate global lock contention during connect/disconnect storms.
