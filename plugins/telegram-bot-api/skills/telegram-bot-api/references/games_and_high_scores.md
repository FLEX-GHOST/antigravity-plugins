# Telegram Games & High Scores Engine Master Reference

This manual provides exhaustive, production-grade specifications for building HTML5 gaming experiences on Telegram using the official Telegram Games API (covering Bot API 7.x through 10.3).

---

## 1. Telegram Games Architecture

Telegram Games are lightweight HTML5 games hosted on external web servers and rendered seamlessly inside Telegram's built-in web browser overlay.

### 1.1 Game Registration via @BotFather
Before sending games via the API, the game entity must be registered with BotFather:
- `/newgame`: Prompts for the bot name, game title, description (0-2048 chars), and a 640x360 demo photo.
- Optionally provide a demo animation (GIF / silent MP4) displayed when users preview the game.
- Yields a unique `game_short_name` (e.g., `lumberjack`, `spacewar`) used across all API calls.

### 1.2 Delivering Games (`sendGame`)

```json
{
  "chat_id": 123456789,
  "game_short_name": "cyber_dash",
  "reply_markup": {
    "inline_keyboard": [
      [
        { "text": "🎮 Play Cyber Dash", "callback_game": {} }
      ],
      [
        { "text": "📢 Community", "url": "https://t.me/cyberdash_news" },
        { "text": "↗️ Share Game", "switch_inline_query": "cyber_dash" }
      ]
    ]
  }
}
```

> [!IMPORTANT]
> **The `callback_game` Mandatory Rule**:
> The first button in the first row of `reply_markup` **must always** be of type `callback_game: {}`. This button triggers the client-side game launch query. Additional buttons (e.g., community channels or inline score sharing) may follow.

---

## 2. High Scores Management

Telegram manages a persistent high-score leaderboard for each game session per chat.

### 2.1 Updating Scores (`setGameScore`)

Updates the score of a user in a game message.

| Parameter | Type | Required | Description / Constraints |
| :--- | :--- | :--- | :--- |
| `user_id` | `Integer` | **Yes** | User identifier whose score is being recorded. |
| `score` | `Integer` | **Yes** | New score, must be a non-negative integer (`>= 0`). |
| `force` | `Boolean` | Optional | Set `true` if the high score is allowed to decrease (useful for correcting score glitches or penalizing cheaters). If `false` and `score <= current_score`, Telegram returns HTTP 400. |
| `disable_edit_message` | `Boolean` | Optional | Set `true` if the game message should **not** automatically update its inline scoreboard display. |
| `chat_id` | `Integer` | Optional | Required if `inline_message_id` is omitted. Unique identifier for target chat. |
| `message_id` | `Integer` | Optional | Required if `inline_message_id` is omitted. Identifier of sent game message. |
| `inline_message_id` | `String` | Optional | Required if `chat_id` and `message_id` are omitted. Identifier of inline message. |

**Return Value**: Returns the updated `Message` object if posted in a chat, or `true` if updating an inline message.

### 2.2 Leaderboard Extraction (`getGameHighScores`)

Fetches the high-score table for a game session.

| Parameter | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `user_id` | `Integer` | **Yes** | Target user identifier. |
| `chat_id` | `Integer` | Optional | Required if `inline_message_id` is omitted. |
| `message_id` | `Integer` | Optional | Required if `inline_message_id` is omitted. |
| `inline_message_id` | `String` | Optional | Required if `chat_id` and `message_id` are omitted. |

**Returns**: An `Array of GameHighScore` objects:
- `position`: `Integer` (1-based ranking in the leaderboard).
- `user`: `User` object (player info).
- `score`: `Integer` (achieved high score).

---

## 3. Launching Games via Callbacks

When a player taps the `callback_game` button:

1. Telegram sends a `callback_query` update containing `game_short_name` and the user credentials.
2. The bot answers the callback using `answerCallbackQuery` with the `url` parameter:

```json
{
  "callback_query_id": "4382bf35613404141",
  "url": "https://game.example.com/play?userId=123456789&chatId=987654321&auth=a7b3c8..."
}
```

Telegram opens the specified URL in the in-app webview container, providing an ultra-smooth, responsive canvas.
