# Interactive Rich Message UI, Headings (`h1`–`h6`), Tables & In-Message Buttons Master Guide (Bot API 10.5 / Layer 233)

Universal, zero-guesswork engineering reference derived verbatim from official **`core.telegram.org/bots/api` (Bot API `10.5`)**, **MTProto Layer `233` TL Schema**, and **`telegramdesktop/tdesktop` (`iv.style` / `iv_rich_page.cpp`)** for building native single-message applications, structured articles, feature matrices, interactive button rows, inline text buttons, and bordered table-cell button cards.

---

## 1. Heading Hierarchy (`<h1>`–`<h6>`) & Client Typography Metrics

Telegram Bot API represents headings via `<h1>`..`<h6>` (Rich HTML), `#`..`######` (Rich Markdown), or `InputRichBlockSectionHeading { type: "heading", size: 1..6, text }` (AST), compiling directly to six dedicated MTProto Layer 233 constructors (`tdesktop/Telegram/SourceFiles/iv/iv.style` verbatim typography):

| HTML / Markdown | AST `size` | MTProto Layer 233 Constructor | In-Chat Rich Message (`messageMarkdown`) | Instant View Article (`defaultMarkdown`) |
| :--- | :---: | :--- | :---: | :---: |
| `<h1>` / `#` | `1` | `pageBlockHeading1#baff072f` | **`19px semibold` / `27px` lineHeight** | **`30px semibold` / `42px` lineHeight** |
| `<h2>` / `##` | `2` | `pageBlockHeading2#096b2aec` | **`18px semibold` / `26px` lineHeight** | **`26px semibold` / `36px` lineHeight** |
| `<h3>` / `###` | `3` | `pageBlockHeading3#67e731ad` | **`17px semibold` / `24px` lineHeight** | **`22px semibold` / `31px` lineHeight** |
| `<h4>` / `####` | `4` | `pageBlockHeading4#b532772b` | **`16px semibold` / `23px` lineHeight** | **`19px semibold` / `27px` lineHeight** |
| `<h5>` / `#####` | `5` | `pageBlockHeading5#dbbe6c6a` | **`15px semibold` / `22px` lineHeight** | **`17px semibold` / `24px` lineHeight** |
| `<h6>` / `######` | `6` | `pageBlockHeading6#682a41a9` | **`14px semibold` / `21px` lineHeight** | **`15px semibold` / `22px` lineHeight** |
| `<p>` (Body) | — | `pageBlockParagraph#467a0766` | `13px` regular | `historyTextStyle` / `24px` lineHeight |
| `<th>` (Table Header) | `is_header` | `pageTableCell#34566b6a (flags.0)` | `13px semibold` / `20px` lineHeight | `16px semibold` / `24px` lineHeight |
| `<pre>` (Code) | `pre` | `pageBlockPreformatted#c070d93e` | `13px` / `20px` lineHeight | `14px` / `22px` lineHeight |
| `<cite>` (Quote Credit) | `credit` | `pageBlockBlockquote.caption` | `13px semibold` / `20px` lineHeight | `semiboldFont` / `24px` lineHeight |
| `<footer>` | `footer` | `pageBlockFooter#48870999` | `12px` / `19px` lineHeight | `11px` / `18px` lineHeight |

**Layout Spacing (`iv.style`):**
- Vertical block gaps (`defaultMarkdownBlockSkips`): headings `16px`; paragraphs, tables, quotes, code, media, and button rows `12px`; channel embeds `8px`; Instant View max page width `732px`.
- **Standard vs Rich Messages:** Standard `sendMessage(parse_mode="HTML")` **rejects** `<h1>`–`<h6>` with HTTP 400 — headings work strictly inside `sendRichMessage` / `editMessageText(rich_message=...)` / `sendRichMessageDraft`.
- **RTL Layout Flag:** Set `InputRichMessage.is_rtl: true` (`richMessage#baf39d8b { flags: 1, rtl: true }`) whenever rendering Right-to-Left languages (Arabic, Persian, Hebrew, Urdu) so tables, blockquotes, lists, and headings align natively RTL.

---

## 2. Three Official In-Message Button Placement Patterns (Bot API 10.5 / Layer 233)

Every in-message button carries a `richButtonStyle#03c610bd` bitmask:
- `style="primary"` (`flags: 1, bg_primary: true`) — solid theme accent fill.
- `style="danger"` (`flags: 2, bg_danger: true`) — red destructive tint (`tintBgOpacity: 0.12`).
- `style="success"` (`flags: 4, bg_success: true`) — green positive tint (`tintBgOpacity: 0.12`).
- `style="link"` (`flags: 8, link: true`) — borderless text link (**allowed ONLY for `type="callback_data"`!**).
- **Omit `style`** (`flags: 0`, no `richButtonStyle`) — neutral surface pill (`windowBgOver`).

### Pattern A — Standalone Button Rows (`<tg-button-row>` → `pageBlockButtonRow#6d640318`)
Use `<tg-button-row align="left|center|right">` (1–8 `<tg-button>` children) for navigation bars, primary CTAs, and multi-column action grids inside the message body (`height: 26px`, `spacing: 6px`, `padding: 17px`, `labelStyle: 13px semibold`):
```html
<tg-button-row align="center">
  <tg-button type="callback_data" style="success" data="action:start">
    <tg-emoji emoji-id="5368324170671202286">🚀</tg-emoji> Primary Action
  </tg-button>
</tg-button-row>
<tg-button-row align="center">
  <tg-button type="callback_data" style="primary" data="nav:section_a">Section A</tg-button>
  <tg-button type="callback_data" style="primary" data="nav:section_b">Section B</tg-button>
</tg-button-row>
<tg-button-row align="center">
  <tg-button type="callback_data" data="view:settings">Settings</tg-button>
  <tg-button type="callback_data" style="danger" data="panel:hide">Hide</tg-button>
</tg-button-row>
```

### Pattern B — Inline Text Buttons Inside Prose (`<p>...<tg-button>` → `RichTextButton` / `textButton#afc79cd6`)
Embed `<tg-button>` directly inside `<p>` when buttons should flow inline within a sentence (ideal for borderless `style="link"` callbacks, inline `copy_text` chips, or inline timestamped triggers):
```html
<p>
  Order #4201:
  <tg-button type="callback_data" style="link" data="order:refresh:4201">Refresh status</tg-button>
  ·
  <tg-button type="copy_text" text="ORD-4201">Copy ID</tg-button>
  ·
  <tg-button type="callback_data" style="success" data="order:confirm:4201">Confirm before <tg-time unix="1798228342" format="t">20:00</tg-time></tg-button>
</p>
```

### Pattern C — Framed CTA Button Card Inside a Bordered Table Cell (`<table><tr><th><tg-button>` → `pageTableCell` + `textButton#afc79cd6`)
Because `RichBlockTableCell.text` accepts ANY `RichText` — and `RichTextButton` (`textButton#afc79cd6`) IS a `RichText` — placing a `<tg-button>` inside a single-cell `<table bordered>` renders a **framed full-width bordered card containing a centered colored button** (useful in channel posts, product cards, and feature showcases):
```html
<table bordered>
  <tr>
    <th align="center">
      <tg-button type="url" style="danger" url="https://t.me/example_bot">Open Bot</tg-button>
    </th>
  </tr>
</table>
```
Compiles deterministically to:
```json
{
  "type": "table",
  "is_bordered": true,
  "cells": [[{
    "is_header": true,
    "align": "center",
    "text": {
      "type": "button",
      "button": { "text": "Open Bot", "style": "danger", "url": "https://t.me/example_bot" }
    }
  }]]
}
```

---

## 3. Complete Verbatim Matrix: All 9 Official `<tg-button>` Types & Attributes

Never guess attribute names (`web_app_url=`, `login_url=`, `switch_inline`, `disabled="true"` all fail with HTTP 400!). Exact official attributes from `core.telegram.org/bots/api`:

| # | `type="..."` | Official HTML Attributes | AST Field (`RichMessageButton`) | Restrictions |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `url` | `url="https://..."` or `url="tg://user?id=123"` | `"url": "..."` | All chats |
| 2 | `callback_data` | `data="..."` (`1–64` UTF-8 bytes) | `"callback_data": "..."` | **Exclusive type allowing `style="link"`** |
| 3 | `web_app` | **`url="https://..."`** *(NOT `web_app_url`)* | `"web_app": {"url": "..."}` | Private chats only; not business accounts |
| 4 | `login_url` | **`url="https://..."`**, `forward-text`, `bot-username`, `request-write-access` | `"login_url": {...}` | Domain set in `@BotFather`; not ephemeral |
| 5 | `switch_inline_query` | `query="..."` | `"switch_inline_query": "..."` | Not channel DMs / business accounts |
| 6 | `switch_inline_query_current_chat` | `query="..."` | `"switch_inline_query_current_chat": "..."` | Not channels / channel DMs / business |
| 7 | `switch_inline_query_chosen_chat` | `query="..."`, `allow-user-chats`, `allow-bot-chats`, `allow-group-chats`, `allow-channel-chats` | `"switch_inline_query_chosen_chat": {...}` | Not channel DMs / business |
| 8 | `copy_text` | `text="..."` (`1–256` chars) | `"copy_text": {"text": "..."}` | One-tap clipboard copy |
| 9 | `disabled` | *(no action attr)* | `"disabled": {}` | Inert `DisabledButton` |

**Button Label Entities Rule (`RichMessageButton.text`):** May contain **ONLY** plain text, `<tg-emoji emoji-id="...">⭐</tg-emoji>` (`RichTextCustomEmoji`), and `<tg-time unix="..." format="...">...</tg-time>` (`RichTextDateTime`).

---

## 4. Tables Deep Dive (`pageBlockTable#bf4dea82` & `pageTableCell#34566b6a`)

- **Boolean Table Attributes Only:** `<table bordered striped compact>` — NEVER write `border="1"` or `class="striped compact"`!
  - `bordered` (`flags.0`) draws `1px` cell borders.
  - `striped` (`flags.1`) alternates row background fills.
  - `compact` (`flags.2`) tightens cell padding (default `cellPadding: margins(8px, 10px, 8px, 10px)`).
- **Rich Table Captions (`<caption>` → `pageBlockTable.title`):** Supports nested `RichText` formatting including `<b>` and `<tg-emoji>` (`<caption><b><tg-emoji emoji-id="...">✨</tg-emoji> Key Features</b></caption>`).
- **Cell Spans, Headers & Alignment (`<th>` / `<td>`):**
  - `<th>` sets `is_header: true` (`flags.0`, `13px semibold` header fill).
  - `colspan="N"` (`flags.1`), `rowspan="N"` (`flags.2`), `align="left|center|right"` (`flags.3`/`flags.4`), `valign="top|middle|bottom"` (`flags.5`/`flags.6`).
  - Omitting `text` in a `RichBlockTableCell` creates an invisible spacer cell (`flags.7 = 0`).
  - **Hard Limits & Scroll:** Maximum **20 columns** (sum of `colspan` per row); Telegram Desktop enforces `minColumnWidth: 96px` and automatically adds a horizontal scrollbar (`scrollbarHeight: 12px`) if wider than the bubble.

---

## 5. Complete Universal Production Recipes (Rich HTML & Structured AST)

### 5.1 Interactive Showcase / Feature Card (Slideshow + Table Matrix + Bordered CTA Cell + Collapsible `<details>` + `<blockquote>`)

```json
{
  "chat_id": -1001234567890,
  "rich_message": {
    "is_rtl": false,
    "media": [
      { "id": "slide_1", "media": { "type": "photo", "media": "FILE_ID_1" } },
      { "id": "slide_2", "media": { "type": "photo", "media": "FILE_ID_2" } }
    ],
    "html": "<tg-slideshow><img src=\"tg://photo?id=slide_1\"/><img src=\"tg://photo?id=slide_2\"/></tg-slideshow><h2>Service Overview</h2><p><tg-emoji emoji-id=\"5368324170671202286\">⚡</tg-emoji> <b>Monitor Bot</b> | @example_bot</p><table bordered compact><caption><b>Key Capabilities</b></caption><tr><th colspan=\"2\" align=\"center\" valign=\"middle\">Feature Matrix</th></tr><tr><td align=\"center\" valign=\"middle\"><b>Latency</b></td><td align=\"center\" valign=\"middle\">Sub-20 ms webhook ingress</td></tr><tr><td align=\"center\" valign=\"middle\"><b>Alerts</b></td><td align=\"center\" valign=\"middle\">Instant admin DM notifications</td></tr></table><table bordered><tr><th align=\"center\"><tg-button type=\"url\" style=\"danger\" url=\"https://t.me/example_bot\">Launch Bot</tg-button></th></tr></table><details><summary><b>Setup Instructions</b></summary><blockquote>Add the bot as administrator, run <code>/start</code> in private chat, and enable monitoring.<cite>Documentation v1.0</cite></blockquote></details><footer>Live updates happen in-place inside this message</footer><tg-button-row align=\"center\"><tg-button type=\"callback_data\" style=\"success\" data=\"act:enable\">Enable</tg-button><tg-button type=\"callback_data\" style=\"primary\" data=\"menu:cfg\">Configure</tg-button></tg-button-row><tg-button-row align=\"center\"><tg-button type=\"callback_data\" data=\"view:stats\">Metrics</tg-button><tg-button type=\"callback_data\" style=\"danger\" data=\"panel:hide\">Hide</tg-button></tg-button-row>"
  }
}
```

### 5.2 Equivalent Structured AST (`rich_message.blocks`, Zero HTML Escaping Bugs)

```json
{
  "chat_id": 123456789,
  "rich_message": {
    "is_rtl": false,
    "blocks": [
      { "type": "heading", "size": 2, "text": "Service Dashboard" },
      {
        "type": "table",
        "is_bordered": true,
        "is_compact": true,
        "caption": { "type": "bold", "text": "Cluster Status" },
        "cells": [
          [{ "is_header": true, "colspan": 2, "align": "center", "valign": "middle", "text": "Runtime Overview" }],
          [
            { "align": "center", "valign": "middle", "text": "Region" },
            { "align": "center", "valign": "middle", "text": { "type": "bold", "text": "eu-central-1" } }
          ]
        ]
      },
      {
        "type": "blockquote",
        "blocks": [{ "type": "paragraph", "text": "All shards healthy and accepting webhooks." }],
        "credit": "Health Watchdog"
      },
      {
        "type": "details",
        "is_open": false,
        "summary": "Recent Events (click to expand)",
        "blocks": [
          {
            "type": "list",
            "items": [
              { "has_checkbox": true, "is_checked": true, "blocks": [{ "type": "paragraph", "text": "TLS 1.3 verified" }] },
              { "has_checkbox": true, "is_checked": true, "blocks": [{ "type": "paragraph", "text": "WAL checkpoint complete" }] }
            ]
          }
        ]
      },
      { "type": "footer", "text": "Updated live in-place via editMessageText" },
      {
        "type": "buttons",
        "align": "center",
        "buttons": [
          { "text": "Refresh", "style": "success", "callback_data": "dash:refresh" },
          { "text": "Settings", "style": "primary", "callback_data": "dash:settings" },
          { "text": "Close", "style": "danger", "callback_data": "dash:close" }
        ]
      }
    ]
  }
}
```

---

## 6. Live In-Place Updates & Official Constraints Checklist

1. **In-Place Updating (`editMessageText` — NOT a separate method!):**
   - Call **`POST /editMessageText`** with `chat_id`, `message_id`, and **`rich_message: InputRichMessage`** (omit `text`!).
   - For inline messages (or `setMySettings(callback_query_mode="auto"|"inline")`), pass `inline_message_id` instead of `chat_id`+`message_id`.
   - For ephemeral rich messages, call **`editEphemeralMessageText`** (`chat_id`, `receiver_user_id`, `ephemeral_message_id`, `rich_message`) and remove with **`deleteEphemeralMessage`**.
   - **ALWAYS execute `answerCallbackQuery` concurrently (`join!`) or BEFORE `editMessageText`** (`tdlib/telegram-bot-api#636` blocks the user's next click until answered!), dedupe via `PANEL_LAST_HASH`, and swallow benign `"message is not modified"`.
2. **Official 13 Named HTML Entities Allowlist:** ONLY `&lt;`, `&gt;`, `&amp;`, `&quot;`, `&apos;`, `&nbsp;`, `&hellip;`, `&mdash;`, `&ndash;`, `&lsquo;`, `&rsquo;`, `&ldquo;`, `&rdquo;` (plus all numeric entities `&#...;` / `&#x...;`).
3. **Line Breaks & Media Spoilers:** Rich HTML collapses literal `\n` to spaces — use `<br/>` or separate blocks; standard `sendMessage` HTML rejects `<br/>` and uses `\n`. For Rich HTML spoilers, add boolean `tg-spoiler` on `<img>`/`<video>` (`<figure><img src="tg://photo?id=p1" tg-spoiler/><figcaption>Caption<cite>Credit</cite></figcaption></figure>`).
4. **Hard Limits:** `<= 32,768` UTF-8 chars · `<= 500` total blocks · `<= 16` nesting depth · `<= 50` media items · `<= 20` table columns · `1–8` buttons per `<tg-button-row>` · `1–64` UTF-8 bytes per `callback_data`.
5. **Expandable Blockquote Breaking Change (Bot API 10.5):** `InputRichBlockExpandableBlockQuotation` and `RichBlockExpandableBlockQuotation` use **`blocks: Array<InputRichBlock>`** (NOT `text`).
