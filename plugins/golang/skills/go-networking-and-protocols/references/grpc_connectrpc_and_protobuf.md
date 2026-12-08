# Production gRPC, ConnectRPC & Protobuf Contract Governance

## 1. Hardened `google.golang.org/grpc` Server & Kubernetes L4 Rebalancing

By default, gRPC connections live **forever** (`MaxConnectionAge = infinity`), which causes catastrophic traffic skew after Kubernetes pod autoscaling behind an L4 `ClusterIP` service. Meanwhile, overly aggressive client pings without matching server `EnforcementPolicy` trigger `GOAWAY ENHANCE_YOUR_CALM` disconnects!

Always coordinate **both** `ServerParameters` and `EnforcementPolicy`:

```go
import (
    "time"
    "google.golang.org/grpc"
    "google.golang.org/grpc/keepalive"
)

srv := grpc.NewServer(
    grpc.MaxRecvMsgSize(4<<20), // 4 MiB hard cap
    grpc.MaxSendMsgSize(4<<20),
    grpc.MaxConcurrentStreams(200),
    grpc.KeepaliveParams(keepalive.ServerParameters{
        MaxConnectionIdle:     5 * time.Minute,
        MaxConnectionAge:      15 * time.Minute, // +/-10% jitter added automatically by grpc-go!
        MaxConnectionAgeGrace: 30 * time.Second, // drain in-flight RPCs after GOAWAY
        Time:                  1 * time.Minute,
        Timeout:               20 * time.Second,
    }),
    grpc.KeepaliveEnforcementPolicy(keepalive.EnforcementPolicy{
        MinTime:             30 * time.Second, // MUST be <= client ClientParameters.Time!
        PermitWithoutStream: true,
    }),
    grpc.ChainUnaryInterceptor(recoveryInterceptor, otelInterceptor, loggingInterceptor, authInterceptor),
    grpc.ChainStreamInterceptor(streamRecoveryInterceptor, streamLoggingInterceptor, streamAuthInterceptor),
)
```

Matching client dial setup (use `grpc.NewClient`, NOT deprecated `grpc.Dial`!):
```go
conn, err := grpc.NewClient(
    "dns:///billing.internal.svc.cluster.local:9090",
    grpc.WithTransportCredentials(tlsCreds),
    grpc.WithDefaultServiceConfig(`{"loadBalancingConfig":[{"round_robin":{}}]}`),
    grpc.WithKeepaliveParams(keepalive.ClientParameters{
        Time:                45 * time.Second, // >= server EnforcementPolicy.MinTime
        Timeout:             15 * time.Second,
        PermitWithoutStream: true,
    }),
)
```
- **Graceful Shutdown:** Call `srv.GracefulStop()` inside a goroutine raced against a drain deadline (`15s`); escalate to `srv.Stop()` if lingering streams ignore `GOAWAY`.
- **Deadline Propagation:** Every client RPC MUST carry a bounded `ctx, cancel := context.WithTimeout(ctx, ...); defer cancel()`. Never create a fresh `context.Background()` inside a server handler when calling downstream gRPC services — pass the inbound `ctx` so deadlines propagate end-to-end!

## 2. Modern `ConnectRPC` (`connectrpc.com/connect`)

When building greenfield Go APIs that need **browser + curl + gRPC + HTTP/1.1 + HTTP/2 + HTTP/3** compatibility on top of standard `net/http` (zero separate gRPC transport stack!):
- **CRITICAL Default Trap:** Connect imposes **NO default message size limit**! Always set `connect.WithReadMaxBytes(4 << 20)` on public servers.
- Disable redirects on Connect clients (`CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }`) and increase `Transport.MaxIdleConnsPerHost` (e.g., `128`).
- Enable h2c cleanly using Go 1.24+ `http.Protocols.SetUnencryptedHTTP2(true)` on both `http.Server` and `http.Transport`.

## 3. Protobuf Schema Governance (`buf`)

1. Run `buf lint` and `buf breaking --against '.git#branch=main'` in CI on every PR.
2. Version packages (`acme.orders.v1`) and mark every removed tag/name `reserved 3, 9; reserved "old_name";`.
3. Never leak generated `*pb.Order` structs into `internal/<domain>` business logic — translate at the `grpc`/`connect` adapter boundary.
