# Rustls 0.23+, Reqwest 0.13+ 5-Layer SSRF Defense & Cryptography

## 1. Rustls `0.23.45+` Single CryptoProvider Rule

Default `rustls 0.23` enables `aws-lc-rs` (with post-quantum `X25519MLKEM768` preferred by default), whereas `reqwest 0.12` (`rustls-tls`) or older transitive deps often enable `ring`. If both features are unified in one binary, `ClientConfig::builder()` **panics at runtime**:
`Could not automatically determine the process-level CryptoProvider from Rustls crate features.`

### Mandatory Prevention
1. Audit unified features: `cargo tree -e features -i rustls`.
2. Disable conflicting defaults (`default-features = false`) to converge on **one** provider (`aws-lc-rs` recommended; `reqwest 0.13` defaults to `rustls` with `aws-lc-rs`).
3. Explicitly install the provider **once** at the very start of `main()` and handle errors explicitly (never silently discard `Err` unless already installed by test harness):
   ```rust
   rustls::crypto::aws_lc_rs::default_provider()
       .install_default()
       .map_err(|_| anyhow::anyhow!("rustls CryptoProvider already installed"))?;
   ```
4. **Absolute Ban:** Never enable `danger_accept_invalid_certs(true)` or `danger_accept_invalid_hostnames(true)`.

## 2. Outbound HTTP (`reqwest`) & 5-Layer SSRF Defense

Share **one** `reqwest::Client` across the entire application (async defaults have **NO timeouts** and unbounded idle pools). Always configure `connect_timeout`, `read_timeout`, `timeout`, `pool_idle_timeout`, and `pool_max_idle_per_host`.

Never call unbounded `.bytes().await` or `.text().await` on untrusted responses — stream via `response.bytes_stream()`, inspect `content_length()` as an early reject hint, count actual yielded bytes against `max_bytes`, and spill large downloads to per-job temp files.

For **any user-supplied URL**, enforce **ALL FIVE** SSRF defense layers:

1. **Strict URL Parsing & Scheme/Port Allowlist:** Parse with `url::Url`; allow only `https` (and `http` if explicitly required) on ports `443`/`80`; reject embedded `username`/`password` (`url.username() != "" || url.password().is_some()`).
2. **Reject Literal Private/Reserved IPs:** IP literals (e.g., `http://169.254.169.254/`, `http://[::ffff:127.0.0.1]/`) **bypass custom DNS resolvers**! Reject them before dialing.
3. **Custom `reqwest::dns::Resolve`:** Filter every resolved `IpAddr` before connecting — block all non-public ranges explicitly (do **NOT** rely on unstable/nightly `IpAddr::is_global()`):
   - IPv4: `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10` (CGNAT), `127.0.0.0/8`, `169.254.0.0/16` (cloud metadata!), `172.16.0.0/12`, `192.168.0.0/16`, `>= 224.0.0.0` (multicast/reserved).
   - IPv6: `::1`, `::`, `fc00::/7` (ULA), `fe80::/10` (link-local), `::ffff:0:0/96` (IPv4-mapped — unpack `to_ipv4_mapped()` and re-check against IPv4 blocklist!).
4. **Redirect Control:** Use `reqwest::redirect::Policy::none()` (preferred) or `Policy::custom` re-validating every hop against Layers 1–3 with a strict max hop cap (`<= 3`).
5. **Disable Ambient Proxy & Cap Resources:** Call `ClientBuilder::no_proxy()`, set strict timeouts, and enforce hard streaming byte limits.

```rust
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};

#[must_use]
pub fn is_blocked_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => is_blocked_v4(v4),
        IpAddr::V6(v6) => is_blocked_v6(v6),
    }
}

fn is_blocked_v4(ip: Ipv4Addr) -> bool {
    let [a, b, ..] = ip.octets();
    ip.is_private()
        || ip.is_loopback()
        || ip.is_link_local()
        || ip.is_broadcast()
        || ip.is_documentation()
        || a == 0
        || (a == 100 && (64..=127).contains(&b)) // 100.64.0.0/10 CGNAT
        || a >= 224                              // multicast & reserved
}

fn is_blocked_v6(ip: Ipv6Addr) -> bool {
    if let Some(v4) = ip.to_ipv4_mapped() {
        return is_blocked_v4(v4);
    }
    let seg0 = ip.segments()[0];
    ip.is_loopback()
        || ip.is_unspecified()
        || ip.is_multicast()
        || (seg0 & 0xfe00) == 0xfc00 // fc00::/7 ULA
        || (seg0 & 0xffc0) == 0xfe80 // fe80::/10 link-local
}
```

## 3. Secrets, Constant-Time MACs, CSPRNG & Passwords

- **Secrets in Memory:** Wrap tokens/keys in `secrecy::SecretString` (`SecretBox<str>`, redacts `Debug`, exposes strictly via `.expose_secret()`) or `#[derive(zeroize::Zeroize, zeroize::ZeroizeOnDrop)]` (note: deriving `ZeroizeOnDrop` alone without `Zeroize` or manual wipe does NOT zero fields!).
- **Constant-Time Verification:** Never compare webhook HMAC signatures or API tokens with `==`. Use `hmac::Mac::verify_slice()` or `subtle::ConstantTimeEq` (after checking equal lengths or hashing both sides). For asymmetric signatures (Ed25519/ECDSA), use the algorithm's `verify()` method.
- **CSPRNG:** Use `rand::rng().fill(...)` (reseed after Unix `fork`!), `OsRng.try_fill_bytes(...)` (`rand 0.9` `TryRngCore`), or `getrandom::fill(...)` (`0.3+`) — never timestamps, PIDs, or deterministic PRNGs.
- **Password Hashing:** Use `argon2` (`Argon2id v19`) inside a **semaphore-bounded `spawn_blocking`** task, validating untrusted PHC string parameter bounds (`m_cost`, `t_cost`, `p_cost`) before verifying so a crafted hash cannot trigger CPU/RAM DoS.
