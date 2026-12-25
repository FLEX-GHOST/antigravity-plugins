# Chat Administration, Forum Topics & Member Moderation Master Reference

This manual provides exhaustive, production-grade specifications for managing groups, channels, forum topics, administrator permissions, member bans, and invite links in the Telegram Bot API (covering Bot API 7.x through 10.5).

---

## 1. Forum Topics Lifecycle (`is_forum: true`)

Forum supergroups organize discussions into distinct conversation threads known as topics. Bots require the `can_manage_topics` administrator right to manage them.

### 1.1 `createForumTopic`
Creates a new topic in a forum supergroup or a private chat with a user.

| Parameter | Type | Required | Description / Constraints |
| :--- | :--- | :--- | :--- |
| `chat_id` | `Integer` or `String` | **Yes** | Target supergroup ID (`-100...`) or username (`@channel`). |
| `name` | `String` | **Yes** | Topic name, strictly 1-128 characters. |
| `icon_color` | `Integer` | Optional | Color of topic icon in RGB decimal format. **Must strictly be one of 6 official colors**: `7322096` (`0x6FB9F0` - Light Blue), `16766590` (`0xFFD67E` - Yellow), `13338331` (`0xCB86DB` - Purple), `9367192` (`0x8EEE98` - Green), `16749490` (`0xFF93B2` - Pink), or `16478047` (`0xFB6F5F` - Red). |
| `icon_custom_emoji_id` | `String` | Optional | Unique custom emoji ID shown as the topic icon. Obtain valid stickers via `getForumTopicIconStickers`. |

**Returns**: `ForumTopic` object containing `message_thread_id`, `name`, `icon_color`, `icon_custom_emoji_id`, `is_closed`, and `is_hidden`.

### 1.2 Topic Modification & Deletion

- `editForumTopic`: Modifies `name` (0-128 chars) and `icon_custom_emoji_id`. Pass an empty string `""` to remove the custom emoji icon.
- `closeForumTopic`: Locks posting in the topic for regular users.
- `reopenForumTopic`: Unlocks an existing closed topic.
- `deleteForumTopic`: Permanently deletes the forum topic thread and all messages within it. Requires `can_delete_messages` admin right.
- `unpinAllForumTopicMessages`: Unpins all pinned messages inside a specific topic (`message_thread_id`). Requires `can_pin_messages`.
- `getForumTopicIconStickers`: Retrieves an array of custom emoji `Sticker` objects approved by Telegram for use as forum topic icons.
- **Private Bot Topic Deep Links (`Bot API 10.4+`)**: `https://t.me/<bot_username>/<message_thread_id>` links directly to a private-chat bot topic (opens strictly for the user who owns that topic).
- **Private Chat Topic Sidebar (`Bot API 10.5+`)**: Toggle sidebar presentation via `setMySettings(has_topic_sidebar=true)`; inspect status on `BotFullInfo.has_topic_sidebar`.

---

## 2. General Forum Topic Management

The "General" topic (`message_thread_id = 1`) is the default topic created automatically in all forum supergroups. It follows specialized administrative methods:

| Method | Purpose | Automatic Side Effect |
| :--- | :--- | :--- |
| `editGeneralForumTopic(chat_id, name)` | Renames the General topic (1-128 characters). | None. |
| `closeGeneralForumTopic(chat_id)` | Locks the General topic from new messages. | None. |
| `reopenGeneralForumTopic(chat_id)` | Unlocks a closed General topic. | Automatically unhides the topic if it was hidden. |
| `hideGeneralForumTopic(chat_id)` | Removes General topic from the top of the topic list. | Automatically closes the topic if it was open. |
| `unhideGeneralForumTopic(chat_id)` | Restores the General topic to the topic list. | None. |

---

## 3. Group & Channel Profile Management

Methods for modifying group metadata, avatars, and pinned messages:

| Method | Key Parameters | Privilege Required | Notes |
| :--- | :--- | :--- | :--- |
| `setChatTitle` | `chat_id`, `title` (1-128 chars) | `can_change_info` | Renames group or channel. |
| `setChatDescription`| `chat_id`, `description` (0-255 chars) | `can_change_info` | Updates chat bio/description. |
| `setChatPhoto` | `chat_id`, `photo` (multipart) | `can_change_info` | Sets chat profile avatar. |
| `deleteChatPhoto` | `chat_id` | `can_change_info` | Removes current avatar. |
| `pinChatMessage` | `chat_id`, `message_id`, `disable_notification`, `business_connection_id` | `can_pin_messages` | Pins message to chat header. |
| `unpinChatMessage` | `chat_id`, `message_id`, `business_connection_id` | `can_pin_messages` | Unpins specific message. |
| `unpinAllChatMessages`| `chat_id` | `can_pin_messages` | Clears all pins. |
| `leaveChat` | `chat_id` | None | Bot voluntarily leaves the chat. |

---

## 4. Member Moderation & Access Control

### 4.1 Banning & Kicking (`banChatMember`)

```json
{
  "chat_id": -1001234567890,
  "user_id": 987654321,
  "until_date": 1729286400,
  "revoke_messages": true
}
```

- **The `until_date` Forever Invariant**:
  - `until_date = 0`: Permanent ban.
  - `until_date < 30` seconds from current time: Interpreted as a **permanent ban**.
  - `until_date > 366` days from current time: Interpreted as a **permanent ban**.
  - `30s <= until_date <= 366 days`: Temporary ban lasting until the specified timestamp.
- **`revoke_messages: true`**: Automatically purges all messages sent by the user in the target supergroup.
- **`unbanChatMember`**: Removes the ban. Set `only_if_banned: true` to prevent accidental un-muting of users who are merely restricted.

### 4.2 Restricting Permissions (`restrictChatMember`)

Applies granular permissions via `ChatPermissions`:
- `can_send_messages`, `can_send_audios`, `can_send_documents`, `can_send_photos`, `can_send_videos`, `can_send_video_notes`, `can_send_voice_notes`, `can_send_polls`, `can_send_other_messages` *(includes HTML widgets since Bot API 10.4)*, `can_add_web_page_previews`, `can_react_to_messages` *(Bot API 10.0)*, `can_change_info`, `can_invite_users`, `can_pin_messages`, `can_manage_topics`.
- **`use_independent_chat_permissions: true`**: Evaluates individual granular media permissions (`can_send_photos`, `can_send_videos`) independently rather than falling back to the broad `can_send_messages` gatekeeper.

### 4.2.1 Chat Reaction Boundaries (`400 BOT_METHOD_INVALID` vs Bot API 10.0)

- **Do NOT invoke MTProto `messages.setChatAvailableReactions` from bot accounts:** Verified against official `core.telegram.org/api/errors.json` and `tdlib/telegram-bot-api#817`, `messages.setChatAvailableReactions` is **permanently prohibited for bots** and always fails with `400 BOT_METHOD_INVALID: The specified method cannot be used by bots` regardless of administrator rights. Chat-wide allowed reaction lists must be configured by a regular human chat administrator.
- **Supported Bot API Reaction Controls (Bot API 10.0+):**
  - `ChatPermissions.can_react_to_messages`: Restrict or grant member reaction privileges via `setChatPermissions` / `restrictChatMember`.
  - `deleteAllMessageReactions(chat_id, message_id)` & `deleteMessageReaction(chat_id, message_id, user_id)`: Remove reactions on specific messages.
  - `setMessageReaction`: Set the bot's own reaction on a message (not chat-wide reaction settings).

### 4.3 Administrator Promotion (`promoteChatMember`)
Promotes a member and configures any of the 18 granular privileges (`can_manage_chat`, `can_post_messages`, `can_edit_messages`, `can_delete_messages`, `can_manage_video_chats`, `can_restrict_members`, `can_promote_members`, `can_change_info`, `can_invite_users`, `can_post_stories`, `can_edit_stories`, `can_delete_stories`, `can_pin_messages`, `can_manage_topics`, `can_manage_bots`).

- `setChatAdministratorCustomTitle`: Sets a custom badge title (0-16 characters, no emojis) displayed next to the administrator's name in message bubbles. **Must be invoked by the group Creator / Owner**.

### 4.4 Bulk Member Unban & Webhook Synchronization Standard (Zero-RAM Streaming & FloodWait Resilience)

In high-volume communities where members may have been removed manually by administrators or via prior automations, bots encounter large backlogs of kicked/banned users (often 5,000+ accounts). Managing mass moderation and unbanning requires adherence to strict engineering invariants:

#### 1. Real-Time Webhook Ingestion (`ChatMemberUpdated`)
- When administrators ban or restrict members manually in the client apps, Telegram dispatches `chat_member` webhook updates.
- **Banned Status (`status: "kicked"`)**:
  - Immediately capture `user.id`, `chat.id`, and `until_date`.
  - Persist the record in local storage and update user cache.
- **Restricted Status (`status: "restricted"`)**:
  - Inspect `can_send_messages`: if `false`, register as restricted/muted.
  - If permissions are restored (`can_send_messages: true` or `status: "member"`), purge corresponding local restriction records.
- **Lifting Bans (`old_status: "kicked" && new_status != "kicked"`)**:
  - Purge ban records immediately from local storage to keep state synchronized with Telegram servers.

#### 2. Streaming Chunked Synchronization (Zero-RAM Inflation)
- Historical banned members cannot be retrieved via basic Bot API HTTP endpoints.
- If querying historical removed users from community channels/supergroups:
  - **Chunked Pagination**: Always fetch in small batches (e.g., 100 users per request using pagination offsets).
  - **Streaming Persistence**: Write each batch immediately to local disk/database and discard the in-memory user objects before requesting the next chunk.
  - **Zero Memory Bloat**: Never accumulate thousands of member objects in heap memory simultaneously.

#### 3. High-Concurrency Resilient Execution Pool (`JoinSet` Sliding Window)
- When executing bulk unbans or bulk permission restores across thousands of users:
  - **Bounded Task Pool**: Never spawn unbounded futures at once. Maintain a strict sliding window of workers (e.g., 20–30 concurrent tasks) using a task supervisor like Tokio `JoinSet`. As each task completes, spawn the next item.
  - **Safe Unban Invariant**: Always invoke `unbanChatMember` with `only_if_banned: true`. This guarantees idempotency and prevents unintended removal of active members.
  - **Deterministic FloodWait Backoff (HTTP 429)**:
    - Inspect `parameters.retry_after` on every 429 response.
    - Execute non-blocking backoff (`sleep(retry_after)`) and retry the specific operation rather than abandoning the job or crashing the pipeline.

---

## 5. Chat Invite Links & Join Requests

### 5.1 Invite Link Lifecycle

| Method | Key Parameters | Returns |
| :--- | :--- | :--- |
| `exportChatInviteLink` | `chat_id` | `String` (New primary invite link; automatically revokes old primary link). |
| `createChatInviteLink` | `chat_id`, `name` (0-32), `expire_date`, `member_limit` (1-99999), `creates_join_request` | `ChatInviteLink` object. |
| `editChatInviteLink` | `chat_id`, `invite_link`, `name`, `expire_date`, `member_limit`, `creates_join_request` | `ChatInviteLink` object. |
| `revokeChatInviteLink` | `chat_id`, `invite_link` | `ChatInviteLink` (Revoked object). |

> [!IMPORTANT]
> If `creates_join_request: true` is passed, `member_limit` **must not** be specified (they are mutually exclusive).

### 5.2 Approving & Declining Join Requests
When a user clicks a join link with `creates_join_request: true`, Telegram delivers a `chat_join_request` update containing `ChatJoinRequest` (`chat`, `from`, `user_chat_id`, `date`, `bio`, `invite_link`).

- `approveChatJoinRequest(chat_id, user_id)`: Admits the user to the chat. Requires `can_invite_users`.
- `declineChatJoinRequest(chat_id, user_id)`: Rejects the request. Requires `can_invite_users`.

---

## 6. Group Member Sampling, Real-Time Validation & Anti-Ghost Architecture

### 6.1 The Telegram Bot API Structural Constraint: No Bulk Member Iteration
In the official Telegram Bot API HTTP specification (`https://core.telegram.org/bots/api`), **no method exists to retrieve or iterate over the entire member list of a supergroup** (there is no `getChatMembers` or `iter_participants` in the Bot API).
- `getChatAdministrators`: The only endpoint returning an array of member objects without needing their `user_id`s beforehand (returns administrators, up to 50).
- `getChatMember(chat_id, user_id)`: Requires supplying the exact `user_id` to inspect a member's current status (`creator`, `administrator`, `member`, `restricted`, `left`, `kicked`).
- `getChatMemberCount`: Returns only the total integer count of members.
- **Hidden Members Supergroups (`has_hidden_members: true`)**: When group owners enable hidden member mode, regular members cannot view the participant list in client apps. While group administrators can view the list in their official Telegram clients, Telegram's HTTP Bot API remains strictly limited to `getChatMember` and `getChatAdministrators`.
- **Zero-MTProto Low-RAM Law**: Heavy MTProto user-session queries (`channels.getParticipants`) are avoided in production bot factory environments due to high memory overhead and socket buffers. High-scale bot architectures rely on lightweight HTTP Bot API methods paired with local persistent storage.

### 6.2 Event-Driven Participant Ingestion
To maintain an accurate, scalable index of active chat participants across large groups:
1. **Message Activity (`message.from`)**: Record active users as messages arrive.
2. **Reactions (`message_reaction`)**: Whenever any member adds or updates a reaction on a message in the chat, extract the `user` object. This captures silent members who interact via emoji reactions without sending text messages.
3. **Text Mentions (`entities` with `type: "text_mention"`)**: Extract the embedded `user` object from text mentions.
4. **Replies & Forwards (`reply_to_message.from` & `forward_origin`)**: Index referenced user objects.
5. **Membership Status Updates (`chat_member`)**:
   - `status: "member"`, `"administrator"`, `"restricted"`: Index the user as an active group member.
   - `status: "left"`, `"kicked"`: Invalidate and purge the user from the active chat index.

### 6.3 Real-Time Membership Validation & Cache Invalidation
When selecting members for group automation features (such as scheduled engagement mentions, games, or activity prompts):
1. **Prioritizing Regular Members (Anti-Admin Dominance)**: In supergroups where administrators are actively indexed, automation flows must strictly prioritize regular (non-administrator) participants. Administrators should only be chosen when regular candidate rosters are exhausted, or in an intentional proportional rotation, ensuring passive/general members are never eclipsed by staff accounts.
2. **Real-Time Verification via `getChatMember`**: Before dispatching mentions or targeting users, verify their status via `getChatMember(chat_id, user_id)`:
   - **Active (`creator`, `administrator`, `member`, `restricted` where `is_member == true`)**: Confirmed active. Refresh their profile metadata in local storage and proceed.
   - **Departed / Banned (`left`, `kicked`, deleted account, or HTTP 400 error)**: Invalidate and purge the user from the local group index immediately to prevent ghost mentions and dead links. Proceed to the next candidate in the queue.
3. **Architectural Guarantees**:
   - Prevents mentioning users who left or were banned from the chat.
   - Dynamic self-healing cache: stale entries are purged upon verification without holding long-lived state in memory.

### 6.4 Pre-Existing & Passive Member Discovery (Users Joined Prior to Bot Installation)
In large Telegram supergroups, many members joined before the bot was added or remain completely silent (sending zero messages, zero reactions, and generating zero real-time join events). Because Telegram Bot API intentionally omits a bulk member enumeration method, bots cannot wait passively for silent members to speak.

#### 6.4.1 The Platform-Wide Candidate Discovery Reservoir
1. **Cross-Group Known Account Reservoir**: High-scale bot platforms maintain a persistent repository of verified Telegram user accounts discovered across all chat interactions, updates, and events over time.
2. **Parallel Candidate Probing via `getChatMember`**:
   - When a bot is added to a large group or when its local chat participant roster is small relative to `getChatMemberCount`, the bot extracts a sample of candidate user identifiers from its known account reservoir (filtering out bots and deleted accounts).
   - The bot executes concurrent, lightweight `getChatMember(chat_id, candidate_user_id)` checks in parallel batches using bounded task workers (e.g., Tokio `JoinSet`).
3. **Instant Confirmation & Automatic Roster Ingestion**:
   - When Telegram returns `status: "member" | "administrator" | "restricted"` (with `is_member == true`), the silent user is mathematically confirmed to be a real, active participant inside this specific supergroup.
   - The bot immediately indexes the user into the group's local participant store as an active member (with initial zero interaction counters), making them immediately eligible for group automations and mentions.
   - As soon as an active member is discovered, remaining speculative tasks in the parallel worker are cancelled to preserve API quotas and guarantee sub-100ms response latency.
4. **Continuous Low-Rate Background Sweeps**:
   - For supergroups where total member count significantly exceeds the discovered local roster, bots schedule periodic, low-frequency discovery batches (probing 10–20 candidates every few minutes).
   - This progressively reveals the pre-existing silent membership over time without hitting Telegram HTTP Bot API rate limits (FloodWait) and with near-zero memory footprint (<10 KB RAM).

