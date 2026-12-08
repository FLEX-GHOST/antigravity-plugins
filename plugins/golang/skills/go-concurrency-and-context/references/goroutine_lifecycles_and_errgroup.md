# Goroutine Lifecycles, Context Propagation & Bounded Worker Pools

## 1. Context Propagation Contract

- Always pass `ctx context.Context` as the **first** argument (`func Fetch(ctx context.Context, id int64) error`). Never store `context.Context` as a struct field (`containedctx` linter).
- Immediately call `defer cancel()` after `context.WithCancel`, `WithTimeout`, `WithDeadline`, or `WithTimeoutCause` so timers and parent references are freed immediately on return.
- Use **`context.WithTimeoutCause(parent, dur, errCause)`** and inspect with `context.Cause(ctx)` to distinguish business cancellation reasons from generic deadline errors.
- Use **`context.AfterFunc(ctx, fn)`** to bridge cancellation onto non-context blocking primitives (`net.Conn.SetDeadline`, C calls, locks) without spawning a watcher goroutine.
- Use **`context.WithoutCancel(ctx)`** strictly when a detached post-response audit/cleanup job must preserve trace/request values while outliving HTTP request cancellation — always pair it with a fresh bounded `context.WithTimeout`.

## 2. Zero Fire-and-Forget Goroutines

Before writing `go ...`, answer two questions: (1) *how does it stop?* and (2) *who waits for it to finish?*

### Modern `sync.WaitGroup.Go` (Go 1.25+)
Replaces error-prone `wg.Add(1)` / `defer wg.Done()` pairs:
```go
var wg sync.WaitGroup
for _, shard := range shards {
    wg.Go(func() {
        processShard(ctx, shard)
    })
}
wg.Wait()
```

### Bounded Parallelism with `golang.org/x/sync/errgroup`
Use `errgroup.WithContext` + `g.SetLimit(n)` for fan-out work where the first error cancels sibling tasks and concurrency stays strictly capped:
```go
g, gctx := errgroup.WithContext(ctx)
g.SetLimit(16) // caps active goroutines; blocks g.Go when saturated

for _, item := range items {
    g.Go(func() error {
        return syncItem(gctx, item)
    })
}
if err := g.Wait(); err != nil {
    return fmt.Errorf("sync batch: %w", err)
}
```

## 3. Fixed Worker Pool for High-Throughput Dispatch (100K-Tenant Scale)

For webhook receivers and multi-tenant bot dispatchers, never spawn one unconstrained goroutine per update. Route updates into a bounded job channel drained by a fixed worker fleet with load-shedding backpressure:

```go
type Dispatcher struct {
    jobs chan Job
    wg   sync.WaitGroup
}

func NewDispatcher(workers, queueCap int, handler func(context.Context, Job)) *Dispatcher {
    d := &Dispatcher{jobs: make(chan Job, queueCap)}
    return d
}

func (d *Dispatcher) Start(ctx context.Context, workers int, handler func(context.Context, Job)) {
    for range workers {
        d.wg.Go(func() {
            for {
                select {
                case <-ctx.Done():
                    return
                case job, ok := <-d.jobs:
                    if !ok {
                        return
                    }
                    handler(ctx, job)
                }
            }
        })
    }
}

// TryEnqueue applies load shedding instead of blocking the webhook fast-ACK path.
func (d *Dispatcher) TryEnqueue(job Job) bool {
    select {
    case d.jobs <- job:
        return true
    default:
        return false
    }
}

func (d *Dispatcher) Shutdown() {
    close(d.jobs)
    d.wg.Wait()
}
```
