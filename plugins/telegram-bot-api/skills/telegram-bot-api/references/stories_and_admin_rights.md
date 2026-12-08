# Telegram Stories & Administrator Rights Master Standard

This document provides the definitive specification for Telegram Stories, Chat Administrator Privileges, and Forum Topic Permissions.

---

## 1. Chat Administrator Rights (`ChatAdministratorRights`)

Telegram Bot API provides granular administrative rights across groups, supergroups, and channels.

### Complete Rights Field Specifications:

| Privilege Field | Type | Context | Description |
| :--- | :--- | :--- | :--- |
| `is_anonymous` | `Boolean` | Groups/Channels | Presence in the chat is hidden; posts on behalf of the chat. |
| `can_manage_chat` | `Boolean` | All | Access chat event log, view boost list, see hidden members, report spam, ignore slow mode, and send messages without paying Stars. Implied by any other privilege. |
| `can_delete_messages` | `Boolean` | All | Delete messages sent by other users. |
| `can_manage_video_chats`| `Boolean` | All | Manage live streams and video chats. |
| `can_restrict_members` | `Boolean` | Groups | Ban, mute, or restrict members; view group statistics. |
| `can_promote_members` | `Boolean` | All | Add new administrators with a subset of their own rights. |
| `can_change_info` | `Boolean` | All | Modify title, photo, description, and group settings. |
| `can_invite_users` | `Boolean` | All | Create and manage invite links. |
| `can_post_stories` | `Boolean` | All | Post stories on behalf of the channel/chat. |
| `can_edit_stories` | `Boolean` | All | Edit stories posted by others, pin stories to chat page, access story archive. |
| `can_delete_stories` | `Boolean` | All | Delete stories posted by other users. |
| `can_post_messages` | `Boolean` | Channels only | Post messages in the channel or approve suggested posts. |
| `can_edit_messages` | `Boolean` | Channels only | Edit messages posted by others and pin messages. |
| `can_pin_messages` | `Boolean` | Groups only | Pin messages in groups and supergroups. |
| `can_manage_topics` | `Boolean` | Supergroups only| Create, rename, close, reopen, and delete forum topics. |
| `can_manage_direct_messages` | `Boolean` | Channels only | Manage direct messages of the channel and decline suggested posts. |
| `can_manage_tags` | `Boolean` | Supergroups only| Edit tags assigned to regular group members. |
| `can_send_welcome_messages` | `Boolean` | All | Manage welcome messages or allow bot to directly transmit them. |

### Setting Default Rights (`setMyDefaultAdministratorRights`):
Configure the default permissions requested when a user adds the bot as an administrator:
```json
{
  "rights": {
    "can_manage_chat": true,
    "can_delete_messages": true,
    "can_restrict_members": true,
    "can_invite_users": true
  },
  "for_channels": false
}
```

---

## 1.1 Chat Member Statuses & Granular Restrictions (`ChatPermissions`)

When inspecting or restricting chat participants via `getChatMember` and `restrictChatMember`:

### The 6 `ChatMember` Status Variants:
1. `ChatMemberOwner`: Group/channel creator (`is_anonymous`, `custom_title`).
2. `ChatMemberAdministrator`: Promoted administrator with granted subset of rights.
3. `ChatMemberMember`: Normal unrestricted participant.
4. `ChatMemberRestricted`: Active participant under specific granular permission limits.
5. `ChatMemberLeft`: User who left the chat or was kicked and unbanned.
6. `ChatMemberBanned`: Permanently banned user (`until_date`).

### Granular Restriction Fields (`ChatPermissions` & `ChatMemberRestricted`):
| Permission Field | Type | Description |
| :--- | :--- | :--- |
| `can_send_messages` | `Boolean` | Send text messages, rich messages, contacts, giveaways, invoices, locations, venues. |
| `can_send_audios` | `Boolean` | Send music audio files. |
| `can_send_documents` | `Boolean` | Send general file documents. |
| `can_send_photos` | `Boolean` | Send photos. |
| `can_send_videos` | `Boolean` | Send video clips. |
| `can_send_video_notes` | `Boolean` | Send round video messages. |
| `can_send_voice_notes` | `Boolean` | Send voice audio messages. |
| `can_send_polls` | `Boolean` | Send polls and checklists. |
| `can_send_other_messages`| `Boolean` | Send animations (GIFs), games, stickers, HTML widgets *(Bot API 10.4+)*, or invoke inline bots. |
| `can_add_web_page_previews`| `Boolean` | Attach link previews to sent messages. |
| `can_react_to_messages` | `Boolean` | Add emoji reactions to messages. *(Defaults to `can_send_messages`)*. |
| `can_edit_tag` | `Boolean` | Edit their own member tag. *(Defaults to `can_pin_messages`)*. |
| `can_change_info` | `Boolean` | Change chat title, photo, and settings. *(Ignored in public supergroups)*. |
| `can_invite_users` | `Boolean` | Add or invite new members. |
| `can_pin_messages` | `Boolean` | Pin messages. *(Ignored in public supergroups)*. |
| `can_manage_topics` | `Boolean` | Create and manage forum topics. |

### Critical `restrictChatMember` Invariants:
1. **The "Forever" Duration Rule**: If `until_date` is `0`, **less than 30 seconds**, or **greater than 366 days** from the current Unix timestamp, Telegram considers the restriction to last **forever**.
2. **`use_independent_chat_permissions`**:
   - If `true`: Permissions are evaluated strictly independently.
   - If `false`: `can_send_other_messages` and `can_add_web_page_previews` automatically imply all media upload rights; `can_send_polls` automatically implies `can_send_messages`.


## 2. Telegram Stories API (`postStory` & `editStory`)

Bots acting on behalf of managed business accounts can publish and edit stories directly in the user's story tray.

### 2.1 Posting a Story (`postStory`):
- **Method**: `POST /postStory`
- **Requires**: The `can_manage_stories` business bot right.

#### Request Body Parameters:
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `business_connection_id` | `String` | **Yes** | Unique identifier of the business connection. |
| `content` | `InputStoryContent` | **Yes** | Photo or video content for the story (`InputStoryContentPhoto` or `InputStoryContentVideo`). |
| `active_period` | `Integer` | **Yes** | Expiration period in seconds before being archived. **Must strictly be one of**: `21600` (6h), `43200` (12h), `86400` (24h), or `172800` (48h). |
| `caption` | `String` | Optional | Story caption (0-2048 characters). |
| `parse_mode` | `String` | Optional | `HTML` or `MarkdownV2`. |
| `areas` | `Array of StoryArea`| Optional | Clickable interactive areas (stickers, locations, URLs, weather pills). |
| `post_to_chat_page` | `Boolean` | Optional | Pass `true` to keep the story permanently accessible on the profile page after expiration. |
| `protect_content` | `Boolean` | Optional | Protects story from forwarding, downloading, and screenshotting. |

### 2.2 Story Areas (`StoryArea` & `AreaPosition`):
Interactive widgets placed over the story *(note: in Bot API 10.4, `StoryAreaPosition` was renamed to **`AreaPosition`**, shared with `TonWalletCardSticker`)*:
- `StoryAreaTypeLocation`: Clickable venue/location pin.
- `StoryAreaTypeSuggestedReaction`: Interactive reaction widget.
- `StoryAreaTypeMessage`: Clickable quote linking to a message.
- `StoryAreaTypeWeather`: Live temperature and weather icon badge.

---

## 3. Forum Topics Administration

For forum-enabled supergroups (`is_forum: true`):
- `createForumTopic(chat_id, name, icon_color, icon_custom_emoji_id)`: Creates topic thread.
- `editForumTopic(chat_id, message_thread_id, name, icon_custom_emoji_id)`: Renames or updates icon.
- `closeForumTopic` / `reopenForumTopic`: Locks/unlocks posting.
- `deleteForumTopic`: Deletes thread and associated messages.
- `unpinAllForumTopicMessages`: Clears pinned messages within topic.
- `editGeneralForumTopic`, `closeGeneralForumTopic`, `hideGeneralForumTopic`: Controls the special "General" topic.
