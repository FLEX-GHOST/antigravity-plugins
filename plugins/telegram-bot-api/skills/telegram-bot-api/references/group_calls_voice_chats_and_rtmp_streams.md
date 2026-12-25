# Telegram Group Calls, Voice/Video Chats, RTMP Livestreams & Assistant Resilience

> **Primary Sources:** Verbatim from `https://core.telegram.org/api/group-calls` and `https://core.telegram.org/api/calls`, plus production multi-tenant voice-chat assistant resilience patterns.

---

## 1. Taxonomy of Telegram Calls & Live Media

| Call Category | Associated Peer | Creation Method | Playback / Scaling Mode |
| :--- | :--- | :--- | :--- |
| **Video Chat** | Basic group or supergroup (max 1 active) | `phone.createGroupCall#48cdc6d8` (`manage_call` right) | WebRTC (`tgcalls`); auto-switches listeners to **Stream Mode** past ~1,000 participants (~100 on test DC) |
| **Channel Livestream** | Broadcast channel (max 1 active) | `phone.createGroupCall#48cdc6d8` (`manage_call` right) | WebRTC or **RTMP**; auto-switches listeners to **Stream Mode** past ~30 participants |
| **Live Story** | User, supergroup, or channel (coexists with video chat!) | `stories.startLive#d069ccde` (returns `STORY_LIVE_ALREADY_%d` if active) | Single publisher (`join_as = inputPeerSelf`), listeners muted; converts to video recording `messageMediaDocument` when ended |
| **E2E Conference Call** | Standalone invite link (`slug`) | `phone.createConferenceCall#7d0444bb` | Blockchain-verified E2E group call; does NOT use Stream Mode |
| **1-to-1 E2E Call** | Two users | `phone.requestCall#42ff96ed` -> `acceptCall` -> `confirmCall` | WebRTC (`phoneConnectionWebrtc` TURN/STUN) + `phone.sendSignalingData#ff7a9383`; upgradable to conference via `phoneCallDiscardReasonMigrateConferenceCall` |

### Scheduling, Recording & Invites
- **Scheduled calls:** Pass `schedule_date` (10 seconds to 8 days ahead) in `phone.createGroupCall`. Scheduled calls **never auto-start** — start manually via `phone.startScheduledGroupCall`. Subscribers (`phone.toggleGroupCallStartSubscription`) receive notifications from service user **`777000`**.
- **Server-side recording:** `phone.toggleGroupCallRecord` (optional `video`, `video_portrait`); finished recording is delivered to the admin's Saved Messages.
- **Speaker invite links:** `phone.exportGroupCallInvite(can_self_unmute=true)` (public chats only) generates an `invite_hash` passed to `phone.joinGroupCall#8fb53057` so invited speakers unmute automatically.

---

## 2. Stream Mode & RTMP Livestreams (External OBS / FFmpeg Publishing)

```tl
phone.groupCallStreamRtmpUrl#2dbf3432 url:string key:string = phone.GroupCallStreamRtmpUrl;
inputGroupCallStream#0598a92a flags:# call:InputGroupCall time_ms:long scale:int video_channel:flags.0?int video_quality:flags.0?int = InputFileLocation;
---functions---
phone.getGroupCallStreamRtmpUrl#5af4c73a flags:# live_story:flags.0?true peer:InputPeer revoke:Bool = phone.GroupCallStreamRtmpUrl;
phone.getGroupCallStreamChannels#1ab21940 call:InputGroupCall = phone.GroupCallStreamChannels;
phone.joinGroupCall#8fb53057 flags:# muted:flags.0?true video_stopped:flags.2?true call:InputGroupCall join_as:InputPeer invite_hash:flags.1?string public_key:flags.3?int256 block:flags.3?bytes params:DataJSON = Updates;
```

### Publishing an RTMP Livestream
1. Call `phone.getGroupCallStreamRtmpUrl(peer, live_story=false, revoke=false)` to obtain the RTMPS `url` and secret stream `key` (pass `revoke=true` to rotate a leaked key).
2. Create the livestream via `phone.createGroupCall(peer, rtmp_stream=true, ...)` (or `stories.startLive(..., rtmp_stream=true)`).
3. Push H.264/AAC directly from FFmpeg or OBS to `<url>/<key>` — zero WebRTC client required on the publisher side! Only this single RTMP publisher supplies media; all Telegram clients play via chunked Stream Mode.

### Detecting Stream Mode & Chunk Playback
Inspect `updateGroupCallConnection#0b783982.params` JSON returned by `phone.joinGroupCall`:
- Normal WebRTC: contains standard `tgcalls` SDP/ICE join response.
- Auto-scaled Stream Mode: `{"stream": true}` (`rtmp` omitted or `false`).
- RTMP Mode: `{"stream": true, "rtmp": true}`.

When `params.stream == true`, download chunks from `groupCall.stream_dc_id` via `upload.getFile` with `location = inputGroupCallStream` and `limit = 1048576` (`1 MiB`), advancing `time_ms` by `segment_duration_ms = 1000 >> scale` (`1000 ms` fixed in RTMP mode):
- On `TIME_TOO_BIG` or `FLOOD_WAIT_%d`: wait **100 ms** (ignore `FLOOD_WAIT` value for live edge polling!) and retry the same `time_ms`.
- On `GROUPCALL_JOIN_MISSING` or `GROUPCALL_FORBIDDEN`: rejoin via `phone.joinGroupCall`.
- If `phone.getGroupCallStreamChannels` returns empty `channels`: publisher hasn't started yet — poll again after `1 s`.

---

## 3. Production Music / Voice Assistant Resilience & Auto-Recovery

Bots cannot join voice chats directly via Bot API — they pair with an MTProto user **Assistant Account** running `tgcalls`. Five critical invariants prevent silent playback hangs:

1. **Verify Live Membership via Bot API BEFORE Joining (`getChatMember`):**
   - Never trust a cached MTProto `PeerRef` blindly — if a group admin banned/kicked the assistant after the last playback, cached `PeerRef` causes cryptic `CHANNEL_PRIVATE` errors.
   - Always probe `getChatMember(chat_id, assistant_user_id)` first:
     - `member` / `administrator` / `creator` / `restricted(is_member=true)` -> proceed directly.
     - `kicked` -> invalidate cached `PeerRef` and `CachedGroupCall`, automatically call `unbanChatMember(chat_id, assistant_user_id)` (succeeds if bot holds `can_restrict_members`), then join via `exportChatInviteLink` / `createChatInviteLink`. If unban fails with `400`, surface an explicit actionable message telling admins to grant `can_restrict_members` or unban the assistant manually.
     - `left` -> join via public `@username` or fresh invite link.
2. **Real-Time Mid-Playback Ban/Kick Detection:**
   - Monitor BOTH Bot API `chat_member` updates targeting `assistant_user_id` (`new_chat_member.status in ("kicked", "left")`) AND MTProto call errors (`CHANNEL_PRIVATE`, `CHANNEL_INVALID`, `USER_BANNED_IN_CHANNEL`, `PARTICIPANT_ID_INVALID`).
   - Immediately tear down the `tgcalls` stream, call `unregister_stream_url()` on the loopback zero-disk proxy, delete the stale "Now Playing" card, invalidate chat-access & group-call caches, and emit **at most ONE** deduplicated notification per `(bot_token_hash, bare_chat_id)` (TTL window prevents duplicate alerts when both webhook and MTProto error fire concurrently).
3. **Channel Playback Admin Authorization:**
   - In broadcast channels, commands arrive as `channel_post` without `from` (only `sender_chat == chat`, or signed `author_signature`). Treat posts originating from the channel itself (`sender_chat.id == chat.id`) as authorized channel admin actions rather than failing with "Admins only".
4. **Zero-Disk Stream Coupling:**
   - Feed `tgcalls` / FFmpeg via the loopback `127.0.0.1:0` HTTP `206` proxy (see `zero_disk_media_streaming_architecture.md`) so audio/video from Telegram messages or external cache channels starts playing within milliseconds with 0 disk I/O.
5. **Lazy Connection & Auto-Leave:**
   - Never connect assistant MTProto sockets during bot startup or non-music commands. Connect lazily on first playback command, and auto-leave empty voice chats after an idle timeout to free WebRTC/FFmpeg CPU and RAM.
