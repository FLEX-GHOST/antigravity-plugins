# Telegram Subscriptions, Verification, Boosts & Star Ledger Master Standard

This document details Telegram Stars channel subscriptions, organization verification APIs, chat boost analytics, and the Star financial ledger.

---

## 1. Paid Channel Subscriptions with Stars (`createChatSubscriptionInviteLink`)

Telegram allows private channels to charge recurring monthly subscriptions in Telegram Stars (`XTR`). Telegram automatically manages membership access and revokes chat membership if a subscriber fails renewal.

### Endpoint:
- `POST /createChatSubscriptionInviteLink`
- **Requires**: The `can_invite_users` administrator privilege in the channel.

### Parameters:
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `chat_id` | `Integer` or `String` | **Yes** | Target channel ID or `@channelusername`. |
| `subscription_price` | `Integer` | **Yes** | Monthly fee in Telegram Stars (1 to 10,000 Stars). |
| `subscription_period` | `Integer` | **Yes** | Duration before renewal in seconds. **Must strictly be `2592000`** (30 days). |
| `name` | `String` | Optional | Descriptive internal link label (0-32 characters). |

### Management & Revocation:
- **`editChatSubscriptionInviteLink`**: Updates link title or parameters.
- **`revokeChatInviteLink`**: Terminates the subscription link. Existing subscribers remain active until their current 30-day period expires.

---

## 2. Organization Verification API (`verifyChat` & `verifyUser`)

Bots representing recognized institutions, governments, or enterprises can programmatically bestow verified badges and custom affiliation labels upon users and chats.

### 2.1 Verifying Chats & Channels (`verifyChat`):
- **Method**: `POST /verifyChat`
- **Parameters**:
  - `chat_id` (Integer or String, Required): Target group, supergroup, or channel. *(Channel direct messages chats cannot be verified).*
  - `custom_description` (String, Optional): Custom verification badge tooltip (0-70 characters).
  - `custom_description_parse_mode` (String, Optional): **Bot API 10.4+**: Formatting mode (`HTML` or `MarkdownV2`) for `custom_description`.
  - `custom_description_entities` (Array of `MessageEntity`, Optional): **Bot API 10.4+**: Explicit entities inside `custom_description`.
- **Revocation**: `POST /removeChatVerification` with `chat_id`.

### 2.2 Verifying Affiliated Users (`verifyUser`):
- **Method**: `POST /verifyUser`
- **Parameters**:
  - `user_id` (Integer, Required): Target user identifier.
  - `custom_description` (String, Optional): Custom role description (e.g. "Senior Staff Engineer", 0-70 characters).
  - `custom_description_parse_mode` (String, Optional): **Bot API 10.4+**: Formatting mode for `custom_description`.
  - `custom_description_entities` (Array of `MessageEntity`, Optional): **Bot API 10.4+**: Explicit entities inside `custom_description`.
- **Revocation**: `POST /removeUserVerification` with `user_id`.

---

## 3. Chat Boosts & Level Analytics (`getChatBoostStatus`)

Channels and supergroups accumulate boosts from Telegram Premium users to unlock custom accent colors, custom wallpapers, background pattern emojis, and story posting rights.

### 3.1 Inspecting Boost Status:
- **Method**: `GET /getChatBoostStatus`
- **Parameters**: `chat_id` (Integer or String, Required).
- **Response**: `ChatBoostStatus`:
  - `level`: Current boost level of the chat.
  - `boost_count`: Total active boosts.
  - `current_level_boost_count`: Boosts applied toward the current level.
  - `next_level_boost_count`: Boosts required to reach the next level.
  - `applied_slot_ids`: Array of slot integers.

### 3.2 Boost Sources (`ChatBoostSource`):
- `ChatBoostSourcePremium`: Boost provided by an active Telegram Premium subscriber.
- `ChatBoostSourceGiftCode`: Boost from a gifted Premium code created by the chat.
- `ChatBoostSourceGiveaway`: Boost from an automated channel giveaway.

### 3.3 Boost Lifecycle Updates:
Bots receiving updates can subscribe to:
- `chat_boost`: Fired whenever a member boosts the chat.
- `removed_chat_boost`: Fired whenever a boost expires or is transferred to another chat.

---

## 4. Star Financial Ledger (`getStarTransactions`)

Telegram Bot API provides a financial transaction ledger tracking all incoming and outgoing Star flows:

### Endpoint:
- `GET /getStarTransactions`
- **Parameters**:
  - `offset` (Integer, Optional): Number of transactions to skip.
  - `limit` (Integer, Optional): Number of transactions to retrieve (1-100, default 100).
- **Response**: `StarTransactions` containing an array of `StarTransaction` records:

```json
{
  "id": "tx_star_984128",
  "amount": 250,
  "date": 1774886400,
  "source": {
    "type": "user",
    "user": { "id": 123456789, "first_name": "Alice" }
  },
  "receiver": {
    "type": "other"
  }
}
```

### Transaction Partner Types:
- `TransactionPartnerUser`: Purchase from or refund to a user.
- `TransactionPartnerAffiliateProgram`: Commission from a Star affiliate program.
- `TransactionPartnerFragment`: Star withdrawal or purchase via Fragment.
- `TransactionPartnerTelegramAds`: Stars spent on Telegram Ads.
- `TransactionPartnerTelegramApi`: Stars deducted for paid broadcasting (`allow_paid_broadcast`).

### Business Account Stars Balance:
- `getBusinessAccountStars(business_connection_id)`: Returns current balance (`StarAmount`) of a connected business account.
