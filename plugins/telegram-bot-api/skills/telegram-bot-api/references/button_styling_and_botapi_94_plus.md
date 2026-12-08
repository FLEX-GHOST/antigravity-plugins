# Telegram Button Styling, Semantic Colors & Bot API 9.4+ Standards

Authoritative specification for native colored inline buttons (`style`), custom emoji icons (`icon_custom_emoji_id`), `<tg-button-row>` rich-message layouts, and zero-duplicate-emoji discipline across Bot API and MTProto pipelines.

---

## 1. Native Button Styling (`style` & `icon_custom_emoji_id`)

Telegram Bot API 9.4+ natively supports semantic colored buttons on inline and reply keyboards without requiring MTProto workarounds:

| Semantic Intent | Bot API `style` | MTProto Flag Equivalent | Canonical Use Cases |
| :--- | :--- | :--- | :--- |
| **Primary (Blue)** | `"primary"` | `bg_primary: true` | Primary navigation, source/channel links, info views, main CTAs. |
| **Success (Green)** | `"success"` | `bg_success: true` | Developer/support links, enabled features, active locks, confirmations, payment approve. |
| **Danger (Red)** | `"danger"` | `bg_danger: true` | Destructive actions (ban, kick, delete, cancel), disabled locks, "Add to Group" CTA highlights. |

```json
{
  "inline_keyboard": [
    [
      {
        "text": "Confirm",
        "callback_data": "order:confirm:42",
        "style": "success",
        "icon_custom_emoji_id": "5368324170671202286"
      },
      {
        "text": "Cancel",
        "callback_data": "order:cancel:42",
        "style": "danger"
      }
    ]
  ]
}
```

---

## 2. Universal Converter & Zero-Loss Invariants

1. **Full Variant Coverage:** When converting internal or MTProto keyboard models into Bot API `InlineKeyboardMarkup` JSON, apply `"style"` and `"icon_custom_emoji_id"` uniformly across **every** button variant (`callback_data`, `url`, `web_app`, `copy_text`, `switch_inline_query`). Never silently drop styling during conversion.
2. **Premium Emoji Error Isolation (NEVER Strip `style`!):**
   - Native `"style"` colors (`primary` / `success` / `danger`) work for **all** bots regardless of Telegram Premium status.
   - Custom emoji icons (`icon_custom_emoji_id`) may fail with `400 Bad Request` if the bot/owner lacks Premium custom emoji entitlements.
   - **Rule:** On a custom-emoji error fallback, strip **ONLY** `icon_custom_emoji_id` and retry once — **NEVER** strip `"style"` or degrade the keyboard to monochromatic buttons!
3. **No Monochromatic Downgrades:** Construct keyboards through centralized typed builders (e.g., `StyledButton::primary(...)`, `StyledButton::success(...)`, `StyledButton::danger(...)`) rather than ad-hoc raw JSON maps that accidentally omit styling.

---

## 3. In-Message Rich Buttons (`<tg-button-row>`) & Zero Duplicate Emoji Exclusivity

1. **`<tg-button-row>` vs `<p>` in `sendRichMessage`:**
   - **NEVER** wrap `<tg-button>` inside `<p>...</p>` (renders broken paragraph text links).
   - **ALWAYS** wrap inside `<tg-button-row><tg-button ...>...</tg-button></tg-button-row>` to compile native `pageBlockButtonRow` / `pageButton` blocks.
2. **Zero Duplicate Emoji Invariant:**
   - When Telegram Premium custom emojis are active (`icon_custom_emoji_id` or `<tg-emoji>`), render **ONLY** the custom emoji — **NEVER** render both a custom emoji AND a fallback unicode glyph side by side (e.g., never `💖 ♡ 4` or `⭐ ★ 10`).
   - **Premium Active:** `icon_custom_emoji_id: "<id>", text: "4"` or `<tg-emoji emoji-id="...">💖</tg-emoji> 4`.
   - **Premium Inactive:** clean standard unicode glyph only: `♡ 4`.
