# Telegram Business Bots & Secretary Mode Master Standard

This document details the Telegram Business Bot architecture, Secretary Mode, permissions, and business account communication rules.

---

## 1. Overview & Connection Architecture

Telegram Business enables users to connect an authorized bot to their personal Telegram account in **Secretary Mode**. The bot can process incoming messages, draft replies, handle customer support, and convert digital assets on behalf of the business owner.

### Quick Start Flow:
1. The bot developer enables **Secretary Mode** in `@BotFather` (`/setcommands` / Bot Settings -> Business).
2. The Telegram Business subscriber connects the bot to their account via Telegram Settings -> Telegram Business -> Chatbots.
3. Telegram delivers an incoming `business_connection` update containing connection metadata and granted permissions (`rights`).

---

## 2. Business Connection Updates & Objects

### 2.1 `BusinessConnection` Object:
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `String` | Unique identifier of the business connection (`business_connection_id`). |
| `user` | `User` | Business account owner who connected the bot. |
| `user_chat_id` | `Integer` | Identifier of a private chat with the user who connected the bot. |
| `date` | `Integer` | Date the connection was established in Unix time. |
| `can_reply` | `Boolean` | `true` if the bot is authorized to act on behalf of the business account. |
| `is_enabled` | `Boolean` | `true` if the connection is currently active; `false` if disconnected. |

### 2.2 Business Message Updates in `Update`:
- `business_connection`: Connection established, updated, or ended.
- `business_message`: New message received or sent in a business-managed chat.
- `edited_business_message`: Message edited in a business-managed chat.
- `deleted_business_messages`: Messages deleted in a business-managed chat.

---

## 3. Communication on Behalf of Business Accounts

When sending messages on behalf of a business connection, pass `business_connection_id`:

```json
{
  "business_connection_id": "biz_conn_998124",
  "chat_id": 123456789,
  "text": "Hello! I am the automated assistant for this account. How can I assist you today?"
}
```

### Supported Methods with `business_connection_id`:
`sendMessage`, `sendPhoto`, `sendVideo`, `sendAudio`, `sendDocument`, `sendAnimation`, `sendVoice`, `sendLocation`, `sendVenue`, `sendContact`, `sendPoll`, `sendDice`, `sendMediaGroup`, `sendPaidMedia`, `sendRichMessage`, `sendChatAction`.

### 3.1 Marking Messages as Read (`readBusinessMessage`):
- **Method**: `POST /readBusinessMessage`
- **Parameters**: `business_connection_id`, `chat_id`, `message_id`
- **Requires**: The `can_read_messages` business bot right.
- **Requirement**: Target chat must have been active within the last 24 hours.

### 3.2 Batch Deleting Messages (`deleteBusinessMessages`):
- **Method**: `POST /deleteBusinessMessages`
- **Parameters**: `business_connection_id`, `message_ids` (Array of 1-100 IDs from the same chat).
- **Requires**: `can_delete_sent_messages` (for bot's own messages) or `can_delete_all_messages` (to delete any message in the chat).

### 3.3 Crucial Restrictions & 24-Hour Active Window:
- Bots can only send or reply to private chats that have had an incoming message **in the last 24 hours**.
- Cannot send inline queries, Web Apps, or login URLs on behalf of business connections.

---

## 4. The 48-Hour Message Editing Invariant


When editing messages in business chats using `editMessageText` or `editMessageMedia`:
- **The Rule**: Business messages that were **not** originally sent by the bot (i.e. messages sent by the human account owner) and do not contain an inline keyboard **can only be edited within 48 hours** from the time they were sent!
- After 48 hours, Telegram rejects any edit attempt with HTTP 400 Bad Request.

---

## 5. Star & Gift Business Operations

### 5.1 Transferring Stars (`transferBusinessAccountStars`)
Transfers Telegram Stars (`XTR`) from the business account balance to the bot's own balance:
- **Method**: `POST /transferBusinessAccountStars`
- **Parameters**:
  - `business_connection_id` (String, Required)
  - `star_count` (Integer, Required): 1 to 10,000 Stars.
- **Requirement**: Requires the `can_transfer_stars` business right.

### 5.2 Converting Gifts (`convertGiftToStars`)
Converts regular virtual gifts received by the business account into Stars:
- **Method**: `POST /convertGiftToStars`
- **Parameters**:
  - `business_connection_id` (String, Required)
  - `owned_gift_id` (String, Required)
- **Requirement**: Requires the `can_convert_gifts_to_stars` business right.

---

## 6. Management Deep-Link Routing

When a business subscriber views a managed chat, Telegram displays a quick action banner at the top ("Managed by @bot"). Tapping this banner redirects the user directly to the bot with a formatted deep link:
```text
/start bizChat<user_chat_id>
```
Bots should parse `bizChat` in their `/start` command handler to display chat-specific automation controls or disable auto-replies for that specific conversation.
