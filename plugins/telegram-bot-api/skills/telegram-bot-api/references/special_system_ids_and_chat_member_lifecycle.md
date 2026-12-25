# Telegram Special System IDs, `sender_chat` Isolation & `ChatMember` Lifecycle State Machine

> **Primary Sources:** Verbatim from `https://core.telegram.org/bots/api` (`Message.sender_chat`, `ChatMember`, `ChatMemberUpdated`, `migrate_to_chat_id`) and production Bot API moderation/FSM invariants (`aiogram#1997`).

---

## 1. Official Placeholder System User IDs & The `sender_chat` Bug

When a message in a group/supergroup is sent **on behalf of a chat** (anonymous admin, linked channel auto-forward, or user posting as their own channel), Telegram populates **`Message.sender_chat`** with the real chat entity and places a **fixed backward-compatibility placeholder user** inside `Message.from`:

| Placeholder `from.id` | Username / Name | When Telegram Emits It | Real Identity Field |
| :--- | :--- | :--- | :--- |
| **`777000`** | `Telegram` (Service Chat) | Auto-forwarded posts from a linked channel into its discussion group (also official Telegram service notifications in DMs) | `message.sender_chat` (linked channel) + `message.is_automatic_forward == true` |
| **`1087968824`** | `@GroupAnonymousBot` | Messages sent by an **anonymous administrator** of the supergroup (or anonymous admin in a channel DM supergroup) | `message.sender_chat` (`sender_chat.id == chat.id`) |
| **`136817688`** | `@Channel_Bot` | Messages sent by a user posting **as a channel they own**, OR a channel voting in a poll | `message.sender_chat` (for messages) / **`poll_answer.voter_chat`** (for polls) |

### Production Moderation & FSM Rules
1. **NEVER key FSM states, rate limits, or moderation records solely on `message.from.id`!** If you ignore `sender_chat`:
   - Every anonymous admin across all unrelated groups collides on user ID `1087968824`.
   - Every different channel posting in a group collides on user ID `136817688` (one channel continues another channel's interactive form!).
   - Canonical actor key: `actor_id = message.sender_chat.map(|c| c.id).unwrap_or(message.from.id)`.
2. **NEVER try to `banChatMember` or `restrictChatMember` on `777000`, `1087968824`, or `136817688`!**
   - To ban a spam channel posting inside a supergroup, call **`banChatSenderChat(chat_id, sender_chat_id = message.sender_chat.id)`** (and `unbanChatSenderChat` to revert).
   - Never treat `is_automatic_forward == true` (`777000`) as a spam link/forward!
3. **Anonymous admin authorization:** If `message.sender_chat?.id == message.chat.id` (and `from.id == 1087968824`), the sender is cryptographically verified by Telegram as a real group administrator (with anonymous right enabled).

---

## 2. Complete `ChatMember` 6-State Machine (`my_chat_member` vs `chat_member`)

| `status` | Struct Type | Is Currently In Chat? | Key Nuances |
| :--- | :--- | :---: | :--- |
| `"creator"` | `ChatMemberOwner` | Yes | Always immune to `banChatMember`/`restrictChatMember`; has `is_anonymous`, `custom_title?` |
| `"administrator"` | `ChatMemberAdministrator` | Yes | Check `can_be_edited` before attempting `promoteChatMember` edits; check granular rights (`can_restrict_members`, `can_delete_messages`, `can_manage_video_chats`, `can_manage_tags`) |
| `"member"` | `ChatMemberMember` | Yes | Carries optional `tag` (member tag) and `until_date` (paid subscription expiry) |
| `"restricted"` | `ChatMemberRestricted` | **CHECK `is_member` Boolean!** | **CRITICAL TRAP:** A user can be `status: "restricted"` with **`is_member: false`** (they left the chat while restricted)! Always check `status == "restricted" && is_member` before treating them as active! |
| `"left"` | `ChatMemberLeft` | No | User voluntarily left or was unbanned (`only_if_banned` / temporary kick expired) |
| `"kicked"` | `ChatMemberBanned` | No | Permanently or temporarily banned (`until_date`); in private chats means **user blocked the bot**! |

### `my_chat_member` vs `chat_member` Delivery Rules
- **`my_chat_member` (delivered by default):**
  - Fires whenever the **bot itself** is added, promoted, demoted, restricted, or removed in any group/channel.
  - **Private chats:** Fires ONLY when a user **blocks** (`member` -> `kicked`) or **unblocks** (`kicked` -> `member`) the bot. Immediately mark `is_blocked = 1` in your tenant's subscriber DB on `kicked` so mass broadcasts never waste rate-limit budget sending `403 Forbidden: bot was blocked by the user`!
- **`chat_member` (OPT-IN ONLY!):**
  - Requires BOTH: (1) bot is an **administrator** in the chat, AND (2) **`"chat_member"` is explicitly included in `setWebhook.allowed_updates`** (omitted by Telegram's default `allowed_updates`!).
  - Carries `invite_link`, `via_join_request`, and `via_chat_folder_invite_link` — authoritative source for real-time join/leave/ban/promotion tracking and force-subscription cache updates (guard against out-of-order `getChatMember` probes using `probe_started_at`).

---

## 3. Basic Group -> Supergroup Migration (`migrate_to_chat_id`)

When a basic group (`chat_id` like `-123456789`) upgrades to a supergroup (`-1001234567890`), Telegram emits:
1. A service message in the old chat with **`Message.migrate_to_chat_id = new_id`**.
2. A service message in the new supergroup with **`Message.migrate_from_chat_id = old_id`**.
3. Any subsequent API call sent to `old_id` fails with `400 Bad Request: group chat was upgraded to a supergroup chat` carrying **`parameters.migrate_to_chat_id`**.

**Deterministic Atomic Migration Handler:**
- Run a single `BEGIN IMMEDIATE` transaction updating `chat_id = new_id` across all group-scoped tables (`groups`, `chat_settings`, `ranks`, `custom_replies`, `user_stats`), handling `ON CONFLICT` cleanly in case both `migrate_to_chat_id` and `migrate_from_chat_id` arrive back-to-back, invalidate in-memory caches for `old_id`, and retry the failed send once against `new_id`.
