# `encoding/json/v2`, `jsontext` & Safe Serialization (Go 1.27+)

Go 1.27 promotes `encoding/json/v2` and low-level `encoding/json/jsontext` to general availability and backs v1 `encoding/json` with the v2 engine.

## 1. Key Behavioral Improvements in `encoding/json/v2`

| Behavior | `encoding/json` (v1) | `encoding/json/v2` (Go 1.27+) |
| :--- | :--- | :--- |
| **Invalid UTF-8 in strings** | Silently replaces with U+FFFD | **Returns an error** (prevents silent corruption/smuggling) |
| **Duplicate JSON object keys** | Last key silently wins | **Returns an error** (eliminates JSON parser-differential vulnerabilities!) |
| **Nil Go slice / map marshal** | Marshals as `null` | Marshals as `[]` / `{}` |
| **Malformed struct tags** | Silently ignored at runtime | Reports explicit runtime error |
| **Case-insensitive field match** | Enabled by default (surprising collisions) | Exact match by default (`MatchCaseInsensitiveNames` opt-in) |
| **Streaming I/O** | Requires `NewEncoder`/`NewDecoder` boilerplate | Direct `json.MarshalWrite(w, v)` & `json.UnmarshalRead(r, &v)` |
| **Performance** | Reflection-heavy v1 unmarshaler | Significantly faster unmarshal + lower allocs |

## 2. Idiomatic `encoding/json/v2` Patterns

```go
package api

import (
    "encoding/json/v2"
    "io"
)

type CreateOrderRequest struct {
    CustomerID string `json:"customer_id"`
    AmountCents int64 `json:"amount_cents"`
    Note       string `json:"note,omitzero"`
}

// Strict decoding rejecting unknown fields, duplicate keys, and invalid UTF-8
func decodeOrder(r io.Reader) (CreateOrderRequest, error) {
    var req CreateOrderRequest
    err := json.UnmarshalRead(r, &req, json.RejectUnknownMembers(true))
    return req, err
}
```

### Safe Incremental Migration from v1
- `encoding/json` v1 remains supported forever under the Go 1 compatibility promise.
- To adopt the v2 API while preserving v1 wire contracts temporarily, pass `jsonv1.DefaultOptionsV1()` and override individual behaviors one at a time (later options override earlier ones):
  ```go
  b, err := jsonv2.Marshal(v, jsonv1.DefaultOptionsV1(), jsonv2.FormatNilSliceAsNull(false))
  ```
- Watch out for tag updates from the experimental phase: `inline` was renamed to `embed`; `omitzero` (Go 1.24+) works cleanly on `time.Time` and custom `IsZero() bool` structs in both v1 and v2.

## 3. Security Rules for JSON APIs (v1 & v2)

1. **Prevent Mass Assignment:** Always unmarshal HTTP requests into dedicated DTO request structs (never directly into DB/domain structs containing `IsAdmin`, `Role`, or `Balance`).
2. **Bound Payload Size Before Decoding:** Wrap `r.Body` with `http.MaxBytesReader(w, r.Body, maxBytes)` before calling `UnmarshalRead` or `json.NewDecoder(r.Body)`.
3. **Reject Unknown Fields & Trailing Data:**
   - In v2: pass `json.RejectUnknownMembers(true)`.
   - In v1: call `dec.DisallowUnknownFields()`, and check that a second `dec.Decode(&struct{}{})` returns `io.EOF` so concatenated JSON objects (`{...}{...}`) cannot smuggle extra payloads.
4. **High-Throughput Token Streaming (`jsontext`):** For multi-megabyte JSON arrays or proxy transforms, stream tokens via `encoding/json/jsontext.NewDecoder` / `NewEncoder` to keep RAM $O(1)$ instead of materializing the whole document.
