# Telegram Bot API FSM, Compact Callbacks, Pagination, Forum Topics & Paid Media

> **Scope**: Production architecture for multi-step Telegram conversational workflows (Finite State Machines), concurrent event isolation, compact 64-byte `callback_data` design, stateless/stateful inline pagination, private-chat & supergroup Forum Topics (`message_thread_id`), and `sendPaidMedia` monetization.

---

## 1. Multi-Tenant FSM Session Isolation & Concurrency Safety (`TG-121`)

In multi-bot or multi-group deployments, keying conversational state strictly by `user_id` causes catastrophic cross-chat and cross-tenant state collisions (e.g., an admin starting a broadcast prompt in Group A accidentally leaks input into Group B or Bot B!).

### A. Canonical 4-Part Composite FSM Key

Always scope FSM state and pending-input maps by **all four dimensions**:

```text
FsmKey = (factory_id, bot_id, canonical_bare_chat_id, user_id)
```

- **Group vs Private Separation**: Including `chat_id` isolates private-chat wizards from group moderation prompts for the same user.
- **Anonymous / Linked-Channel Guard**: Never store FSM state for system placeholder IDs (`777000`, `1087968824`, `136817688`) — inspect `sender_chat` first (`TG-084`).
- **Mandatory TTL & Explicit Cancellation**: Every pending FSM step MUST carry an `expires_at` timestamp (typically `5–15 minutes`), an explicit `/cancel` + inline Cancel button escape hatch, and periodic sweeper eviction (`shrink_dashmap_if_bloated`) so abandoned flows never leak RAM or trap users permanently.

### B. Per-Key Event Serialization (Preventing Double-Execution Races)

Under concurrent webhook delivery, a user sending two rapid messages (or double-tapping a confirm button) can spawn two handlers that both read the **same** FSM state snapshot before either transitions or clears it — causing one-shot actions (transfers, installs, paid broadcasts) to execute **twice**.

- Acquire a lightweight per-`FsmKey` async lock (`Mutex` in a bounded map or Redis lock `SET fsm:lock:{key} NX PX 30000` for multi-node clusters) before reading and mutating FSM state.
- **Deadlock Invariant**: NEVER await the user's *next* incoming message inside a locked handler — return immediately after storing the next state so the lock releases!

---

## 2. Compact 64-Byte `callback_data` Encoding & Stateless Pagination

Telegram strictly enforces `1–64` UTF-8 bytes on `InlineKeyboardButton.callback_data` (`BUTTON_DATA_INVALID` above 64 bytes).

### Designing Resilient Callback Schemas

| Pattern | Example (`<= 64 B`) | Strengths & Guardrails |
| :--- | :--- | :--- |
| **Colon-delimited verbs** | `s:t:14:2` (`settings:toggle:flag14:page2`) | Human-debuggable, zero server storage, tiny byte footprint. |
| **Bitmask flags** | `cfg:0x3f:p1` | Encodes 32+ boolean toggles in 10 bytes. |
| **Short opaque store ID** | `w:9f3a8c12` (8-hex key -> DB/TTL map) | Mandatory when payload carries long URLs, UUIDs, or multi-field filter structs. |
| **Owner-bound authorization prefix** | `{requester_uid}:act:{target}:{page}` | Verifies `callback_query.from.id == requester_uid` in O(1) before executing group panel clicks (prevents unauthorized bystanders from clicking another admin's menu!). |

### Stateless Pagination Invariants

1. **Zero Server-Side Cursor Bloat**: Embed `page` (1-indexed integer) directly in `callback_data` (`list:{scope}:{page}`) and query `LIMIT page_size OFFSET (page - 1) * page_size` (or keyset cursor token for large tables).
2. **Stale-Page Bounds Clamping**: If items were deleted while a user viewed Page 5 and now only 3 pages exist, ALWAYS clamp `page = page.clamp(1, total_pages.max(1))` instead of rendering a broken blank screen or panicking!
3. **Zero-HTTP No-Op Button**: Clicking the current page indicator (`2 / 5`) MUST still call `answerCallbackQuery(callback_query_id)` (unlocking Telegram `#636`) without calling `editMessageText`!
4. **Destructive Confirmation Gate**: Any irreversible action (`delete_bot`, `purge_all_replies`, `offboard_factory`) MUST transition inline to a 2-button confirm/cancel state (`style: "danger"` confirm + `style: "primary"` cancel) rather than firing on first tap.
5. **Toast vs Alert UX**: Use silent `answerCallbackQuery` (`show_alert: false`) for toggles and navigation; reserve `show_alert: true` modal popups strictly for permission denials, quota errors, and irreversible warnings.

---

## 3. Forum Topics (`message_thread_id`) in Supergroups & Private Chats (Bot API 9.3+ / 10.5)

Forum topics are supported in BOTH **forum supergroups** (`chat.is_forum == true`) AND **private chats with bots** where forum topic mode is enabled (`BotFullInfo.has_topics_enabled == true`, configurable via `setMySettings(has_topics_enabled=true)`).

### Production Rules & Subtle Traps

1. **Propagate `message_thread_id` Consistently**:
   - When replying to a message inside a topic (`msg.is_topic_message == true`), pass `message_thread_id` to `sendMessage`, `sendPhoto`, `sendRichMessage`, `sendChatAction`, `copyMessage`, `sendInvoice`, `sendPaidMedia`, etc.
2. **General Topic ID `1` Trap**:
   - In forum supergroups, the **General** topic has internal ID `1`, and regular messages in General often arrive with `is_topic_message: false` (or `message_thread_id: 1`). Passing `message_thread_id: 1` unconditionally to certain methods in non-forum chats returns `400 Bad Request: message thread not found`. Only pass `message_thread_id` when `msg.is_topic_message == true` (or inside private-chat topic mode when targeting a specific non-general thread).
3. **Private-Chat Topic Management**:
   - Bots with `has_topics_enabled` can organize AI threads, support tickets, or multi-bot logs per topic using `createForumTopic`, `editForumTopic`, `deleteForumTopic`, `unpinAllForumTopicMessages`, and `BotFullInfo.has_topic_sidebar`.

---

## 4. `sendPaidMedia` Monetization & Telegram Business / Gifts (Bot API 9.3–10.5)

### A. Official `sendPaidMedia` Constraints

| Parameter | Official Wire Constraint | Operational Rule |
| :--- | :--- | :--- |
| `star_count` | Integer `1–25000` | Stars required to unlock media (`25,000` XTR cap verified verbatim on `core.telegram.org/bots/api`). |
| `media` | `Array<InputPaidMedia>`, `1–10` items | Photos and videos only (`InputPaidMediaPhoto`, `InputPaidMediaVideo`). |
| `payload` | String `0–128` bytes | Opaque internal fulfillment/attribution payload (not shown to user). |
| `caption` | String `0–1024` chars after entity parse | Supports `parse_mode`, `caption_entities`, and `show_caption_above_media`. |
| **Stars Proceeds Custody** | Automatic by `chat_id` type | If `chat_id` is a **channel**, Stars credit to the **channel's balance**; otherwise they credit to the **bot's balance**. |

### B. Telegram Business & Managed Gifts

- **Business Scope (`business_connection_id`)**: Always isolate Business handlers by `business_connection_id` and respect `BusinessBotRights` (`can_reply`, `can_read_messages`, `can_delete_sent_messages`, `can_delete_all_messages`, `can_view_gifts_and_stars`, `can_convert_gifts_to_stars`).
- **Gifts & Collectibles (`9.3+`)**: Query via `getUserGifts`, `getChatGifts`, and `getBusinessAccountGifts` (`exclude_limited_upgradable`, `exclude_limited_non_upgradable`, `exclude_from_blockchain`). Note `deleteBusinessAccountGift` only deletes **non-limited, unrefunded** regular gifts without converting them to Stars.
