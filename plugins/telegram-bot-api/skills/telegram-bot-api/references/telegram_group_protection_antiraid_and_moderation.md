# Telegram Group Protection, Anti-Raid, Anti-Flood, Night Mode & Moderation Engines

> **Scope**: Verbatim official Telegram Bot API moderation invariants (`banChatMember`, `unbanChatMember`, `restrictChatMember`, `promoteChatMember`, `deleteMessages`) paired with high-throughput Anti-Flood, Anti-Raid, Anti-Admin-Abuse (Mass-Ban Guard), Night Mode, and homoglyph-resistant content filtering architectures.

---

## 1. Official Telegram Moderation Traps (Zero-Guesswork Wire Rules)

| Method | Critical Official Behavior & Trap | Mandatory Production Invariant |
| :--- | :--- | :--- |
| **`banChatMember`** | If `until_date` is **`< 30 seconds`** or **`> 366 days`** from current Unix time, Telegram treats the ban as **PERMANENT (forever)**! In supergroups/channels, `revoke_messages` defaults/behaves as deleting user history when requested. | For temporary kicks (remove without permanent ban list entry), set `until_date = now + 35..60` (or follow with `unbanChatMember(only_if_banned=true)`). Never pass `now + 10` (`TG-122`)! |
| **`unbanChatMember`** | **CRITICAL TRAP:** By default (`only_if_banned: false`), calling `unbanChatMember` on a user who is currently a regular member **KICKS them from the supergroup**! | ALWAYS pass **`"only_if_banned": true`** when lifting a ban (`TG-123`)! |
| **`restrictChatMember`** | Without **`use_independent_chat_permissions: true`**, setting `can_send_other_messages` or `can_add_web_page_previews` silently implies `can_send_messages`, `can_send_photos`, `can_send_videos`, `can_send_audios`, `can_send_documents`, `can_send_voice_notes`, and `can_send_video_notes`! Same `< 30s` / `> 366d` = forever rule applies to `until_date`. | ALWAYS pass **`"use_independent_chat_permissions": true`** (`TG-124`). Note Bot API `10.0+`: omitted `can_react_to_messages` inherits `can_send_messages`. Pass `true` for all permissions to lift restrictions early. |
| **`promoteChatMember`** | Passing **`false` for all boolean parameters** demotes an administrator cleanly back to regular member. Bot can ONLY demote admins it promoted directly or indirectly (unless supergroup creator intervenes). | Explicitly set all admin booleans to `false` when demoting rogue admins. Note modern rights: `can_manage_tags` (member tags) and `can_send_welcome_messages`. |
| **`deleteMessages`** | Accepts **`1–100`** message IDs per call; messages older than **48 hours** cannot be deleted; **private-chat dice messages** can ONLY be deleted after **24 hours**; supergroup/channel/topic creation service messages cannot be deleted. | Chunk deletion batches strictly into slices of `<= 100` (`TG-125`), deduplicate IDs, and handle partial/old-message rejections cleanly. |

---

## 2. Sliding-Window Anti-Flood & Anti-Raid Engines

### A. Lock-Free Sliding-Window Anti-Flood (`FloodTracker`)

- **Scope Key**: `(bot_id, canonical_bare_chat_id, user_id)` — never leak flood counters across bots or chats.
- **Zero-Allocation Ring/Window**: Store compact `(count, window_start_instant)` or fixed small ring of timestamps per key; prune entries older than `60s` inside the central 30s sweeper and call `shrink_dashmap_if_bloated`.
- **Mandatory Exemptions Before Checking**:
  1. Bot self ID & system placeholder IDs (`777000`, `1087968824`, `136817688` — check `sender_chat` first, `TG-084`).
  2. Real Telegram chat `creator`, verified chat administrators, and bot/factory owners (never punish legitimate owners under lock rules!).

### B. Anti-Admin-Abuse (Mass-Ban / Nuke Guard)

Rogue or compromised group administrators can wipe thousands of members in seconds if unguarded:

1. **Opt-In Requirement**: Ensure `allowed_updates` explicitly includes `"chat_member"` (`TG-126`) and the bot holds `can_promote_members` + `can_restrict_members`.
2. **Velocity Tracking**: On every `chat_member` transition where `old_status` was active and `new_status` is `"kicked"` or `"restricted"` (with `is_member == false`), increment a sliding-window counter keyed by `(bot_id, bare_chat_id, actor_user_id)` (e.g., threshold `N` bans/kicks within `W` minutes, configurable per group).
3. **Hard-Coded Sovereign Exemptions**:
   - NEVER demote or alert against: (a) the **actual Telegram supergroup creator** (`status == "creator"`, verified live — NOT merely a custom bot rank!), (b) the **sub-bot owner/developer**, or (c) the **owning factory developer**.
4. **Atomic Containment Action**:
   - Immediately strip all internal bot ranks for `actor_user_id` in that chat.
   - Call `promoteChatMember` with ALL permission booleans set to `false` to strip Telegram admin rights.
   - Dispatch a structured RTL/LTR security alert naming the offending admin, threshold breached (`N` members in `W` min), group owner, and active moderators (with clean Unicode mention sanitization and zero-width filtering!).

---

## 3. Scheduled Night Mode & Feature-Gated Lock Pipelines

### A. Zero-Wakeup Night Mode Supervisor

Instead of scanning every group in every bot every 30 seconds:

1. Maintain an atomic boolean flag `has_nightmode_expiry: AtomicBool` on each loaded `AppContext` (set `true` ONLY when at least one group in that bot has an active timed night mode!).
2. The central 30-second sweeper skips `check_and_expire_nightmode` in O(1) for the 99% of bots where `has_nightmode_expiry == false` (zero SQLite queries on idle bots!).
3. **Restricted Governance**: Restrict Night Mode & Anti-Spam/Anti-Raid configuration controls strictly to verified sovereign authorities (**source developer, bot owner, and actual Telegram group creator**) and bind inline panel buttons to `requester_user_id` so bystanders cannot toggle locks.

### B. Complete Lock Matrix (Including Inline `via_bot` & Modern Polls)

A production lock engine must inspect ALL modern Telegram `Message` fields — not just `text` and `photo`:

| Lock Category | Exact Telegram Wire Fields to Inspect |
| :--- | :--- |
| **Links & Usernames** | `entities` / `caption_entities` of type `url`, `text_link`, `mention`, `text_mention`, plus `link_preview_options` / `external_reply` |
| **Inline Bots (`via_bot`)** | `message.via_bot` (catches inline game/image bots invoked via `@otherbot query`!) |
| **Polls & Quizzes (All Variants)** | `message.poll` (including Bot API 10.x polls with media attachments inside `poll.options` or URLs in `poll.question` / `poll.explanation`!) |
| **Forwards & Quotes** | `message.forward_origin` AND `message.external_reply` / `message.quote` |
| **Media & Stickers** | `photo`, `video`, `animation`, `document`, `audio`, `voice`, `video_note`, `sticker`, `story`, `paid_media`, `checklist`, `contact`, `location`, `dice` |
| **Edits (Anti-Reaction Safe)** | `edited_message` ONLY when `edit_fingerprint` confirms `edit_ts > prev_ts && content_hash_changed` (never delete on emoji reactions!) |

---

## 4. Homoglyph-Resistant Content Filtering & Auto-Media Clean-Track

1. **Unicode & Zero-Width Normalization**: Strip zero-width joiners/markers (`U+200B..U+200F`, `U+202A..U+202E`, `U+2060..U+206F`, `U+FEFF`), normalize Arabic diacritics/tatweel (`U+0640`, `U+064B..U+065F`) and NFKC homoglyphs BEFORE matching bad-word lists so spammers cannot bypass filters with invisible characters.
2. **Pre-Compiled Multi-Pattern Matching**: Compile per-chat bad-word dictionaries using Aho-Corasick or `RegexSet` cached in `AppContext` (invalidated on add/remove) — never recompile regexes on every incoming message!
3. **Auto-Media Clean-Track Batching**: Track temporary media/bot messages in an indexed TTL table (`clean_track`), gated by an atomic `has_auto_media_enabled` flag, and delete expired batches using `deleteMessages` in chunks of `<= 100` IDs per HTTP call (`TG-125`).
