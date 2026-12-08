# Telegram Stars, Paid Media & Star Gifts Reference

This reference documents the complete monetization, digital goods, and gift architecture introduced in Telegram Bot API 7.x, 8.x, 9.x, and 10.x.

---

## 1. Telegram Stars Architecture (`XTR`)

Telegram Stars (`XTR`) is Telegram’s native digital currency for in-app purchases, digital goods, and premium bot features across iOS, Android, and Desktop (fully compliant with Apple App Store and Google Play billing guidelines).

### Key Technical Characteristics:
- Currency code: `"XTR"`
- Zero external payment provider token: The `provider_token` field in `sendInvoice` / `createInvoiceLink` / `InputInvoiceMessageContent` **must be omitted** when charging in Stars.
- Refund method: `refundStarPayment(user_id, telegram_payment_charge_id)`.
- Transaction history: Available via `getStarTransactions`.

---

## 2. Paid Media (`sendPaidMedia`)

Allows bots and channels to sell exclusive photos, videos, and live photos. Content is blurred and locked behind a paywall until the user unlocks it using Stars.

### Endpoint:
- `POST /sendPaidMedia`

### Request Parameters:

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `chat_id` | `Integer` or `String` | **Yes** | Target chat ID or `@channelusername`. If a channel, Star proceeds credit to the channel balance; otherwise to the bot. |
| `star_count` | `Integer` | **Yes** | Number of Stars required to unlock (1 to 25,000). |
| `media` | `Array of InputPaidMedia` | **Yes** | Up to 10 items (`InputPaidMediaPhoto`, `InputPaidMediaVideo`, `InputPaidMediaLivePhoto`). |
| `payload` | `String` | Optional | Bot-defined internal tracking payload (0-128 bytes). |
| `caption` | `String` | Optional | Caption displayed below/above preview (0-1024 characters). |
| `parse_mode` | `String` | Optional | `HTML` or `MarkdownV2`. |
| `show_caption_above_media`| `Boolean` | Optional | Renders caption above media preview. |
| `allow_paid_broadcast` | `Boolean` | Optional | **Allows up to 1,000 messages/sec**, bypassing broadcasting limits for 0.1 Stars/message. |
| `protect_content` | `Boolean` | Optional | Prevents forwarding, copying, and saving. |

### Wire Example:
```json
{
  "chat_id": "@premium_channel",
  "star_count": 50,
  "media": [
    {
      "type": "photo",
      "media": "https://example.com/exclusive_cover.jpg"
    },
    {
      "type": "video",
      "media": "https://example.com/exclusive_tutorial.mp4"
    }
  ],
  "caption": "🔒 <b>Exclusive 2026 Strategy Guide</b>",
  "parse_mode": "HTML",
  "allow_paid_broadcast": false
}
```

---

## 3. High-Throughput Paid Broadcasts (`allow_paid_broadcast`)

Telegram normally throttles bot broadcast messaging to ~30 messages per second across chats.

### The 1,000 msg/sec High-Velocity Protocol (`core.telegram.org/bots/faq`):
By enabling Paid Broadcasts in `@BotFather` and setting `allow_paid_broadcast: true`:
- **Eligibility:** Requires **`≥ 100,000 Telegram Stars`** on the bot's balance **AND** **`≥ 100,000` monthly active users**.
- The bot can transmit up to **1,000 messages per second**.
- Telegram charges **0.1 Telegram Stars per successful message *above* the free 30 msg/sec** allowance *(failed sends such as `403 blocked` are not charged)*.
- Fees are automatically deducted from the bot’s Star balance.
- Supported in: `sendMessage`, `sendRichMessage`, `sendPhoto`, `sendLivePhoto`, `sendVideo`, `sendPaidMedia`, `sendDocument`, `sendWidget`, `sendSharedWidget`, etc.
- For Little's Law concurrency sizing, AIMD pacing, and 1M-user cost math, see [`high_load_and_floodwait_architecture.md`](high_load_and_floodwait_architecture.md).

---

## 4. Star Gifts & Blockchain Collectibles

Introduced in Bot API 8.0+ and expanded in 9.x/10.x, Telegram enables bots to view, send, manage, and convert virtual and blockchain-based gifts.

### 4.1 Gift Retrieval & Sending
- `getAvailableGifts`: Retrieves all catalog gifts currently available for purchase and gifting on Telegram.
- `getUniqueGift(name)` *(Bot API 10.4+)*: Retrieves a `UniqueGift` object by its unique `name`.
- `sendGift(user_id, gift_id, text, text_parse_mode, text_entities, is_private)`: Sends a gift directly to a user in exchange for Stars from the bot balance.

### 4.2 Business Account Gift & Star Management
For bots connected to business accounts (`business_connection_id`):
- `getOwnedGifts`: Retrieves gifts owned by the business account.
  - `exclude_from_blockchain` (Boolean): Excludes gifts assigned to the TON blockchain that cannot be transferred inside Telegram.
  - `exclude_unique` (Boolean): Exclude unique collectible gifts.
  - `sort_by_price` (Boolean): Sort by gift value.
- `convertGiftToStars(business_connection_id, owned_gift_id)`: Converts an eligible regular gift into Telegram Stars directly credited to the business account balance. Requires the `can_convert_gifts_to_stars` business bot right.
- `deleteBusinessAccountGift(business_connection_id, owned_gift_id)` *(Bot API 10.4+)*: Deletes an unlimited (omitted `total_count`), non-refunded regular gift owned by a managed business account **without** receiving Stars. Requires `can_convert_gifts_to_stars`.
- `upgradeGift(business_connection_id, owned_gift_id, keep_original_details, star_count)`: Upgrades a regular gift to a unique collectible/NFT gift. Requires `can_transfer_and_upgrade_gifts` (and `can_transfer_stars` if paid upgrade).
- `transferBusinessAccountStars(business_connection_id, star_count)`: Transfers 1-10,000 Telegram Stars from the connected business account balance directly into the bot's Star balance. Requires the `can_transfer_stars` right.

### 4.3 Unique Collectible Gifts (`UniqueGiftInfo`)
Unique gifts are limited-edition NFT-style assets with attributes, serial numbers, and blockchain portability:
- Resale currencies: Supported in `"XTR"` (Stars) or `"TON"` (Telegram Open Network blockchain).
- Origins: `"upgrade"`, `"transfer"`, `"resale"`, `"gifted_upgrade"`, `"offer"`.
- Attributes include `transfer_star_count` and `next_transfer_date`.

---

## 5. Suggested Post Pricing Standards (`SuggestedPostPrice`)

Channels accepting sponsored suggested posts can receive price proposals in Stars or TON:

| Currency | Code | Smallest Unit | Minimum Price | Maximum Price |
| :--- | :--- | :--- | :--- | :--- |
| **Telegram Stars** | `"XTR"` | 1 Star | 5 Stars | 100,000 Stars |
| **TON Cryptocurrency** | `"TON"` | Nanograms | 10,000,000 (0.01 TON) | 10,000,000,000,000 (10,000 TON) |

- **Execution Invariant**: Paid posts published to channels via this handshake receive the flag `Message.is_paid_post: true`. The channel must keep the post published for at least 24 hours without deletion in order to receive payout credit.
- **Paid Messages Waived (`Bot API 10.4+`)**: When a sender messages a user using a link that waives Telegram Stars fees, Telegram emits a service message carrying `Message.paid_messages_waived` (`PaidMessagesWaived`).

