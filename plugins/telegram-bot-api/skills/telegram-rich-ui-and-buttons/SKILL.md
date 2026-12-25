---
name: telegram-rich-ui-and-buttons
version: 14.0.0
description: >-
  Bot API 10.5 & MTProto Layer 233 Rich Messages, h1-h6 heading scale (tdesktop iv.style verbatim px/lineHeight), bordered compact tables, 3 in-message button patterns (<tg-button-row>, inline <p><tg-button>, framed table-cell CTA button), all 9 <tg-button> types, live in-place editMessageText(rich_message), <details>, 50-media carousels, and Zero Duplicate Emoji Exclusivity.
license: MIT
---

# Telegram Rich Messages, Headings (`h1`–`h6`), Tables & In-Message Buttons

Zero-guesswork standard for `sendRichMessage`, `editMessageText(rich_message=...)`, `editEphemeralMessageText`, and `sendRichMessageDraft`.

## 1. Exact Heading Scale (`tdesktop/Telegram/SourceFiles/iv/iv.style` & Layer 233)
- `<h1>` (`size: 1`, `pageBlockHeading1#baff072f`): **`19px semibold / 27px`** in-chat (`30px / 42px` Instant View)
- `<h2>` (`size: 2`, `pageBlockHeading2#096b2aec`): **`18px semibold / 26px`** in-chat (`26px / 36px` IV)
- `<h3>` (`size: 3`, `pageBlockHeading3#67e731ad`): **`17px semibold / 24px`** in-chat (`22px / 31px` IV)
- `<h4>` (`size: 4`, `pageBlockHeading4#b532772b`): **`16px semibold / 23px`** in-chat (`19px / 27px` IV)
- `<h5>` (`size: 5`, `pageBlockHeading5#dbbe6c6a`): **`15px semibold / 22px`** in-chat (`17px / 24px` IV)
- `<h6>` (`size: 6`, `pageBlockHeading6#682a41a9`): **`14px semibold / 21px`** in-chat (`15px / 22px` IV)
- Body `<p>`: `13px`; `<th>`: `13px semibold / 20px`; `<footer>`: `12px / 19px`; heading blockSkip `16px`, standard blockSkip `12px`.
- Verify via MCP `lookup_telegram_spec(kind="heading-scale")`.

## 2. All Three Official In-Message Button Placement Patterns
1. **Standalone Button Rows (`<tg-button-row align="left|center|right">` → `pageBlockButtonRow#6d640318` + `pageButton#692a5488`):** 1–8 buttons per row (`height: 26px`, `spacing: 6px`).
2. **Inline Text Buttons (`<p>...<tg-button ...>...</tg-button>...</p>` → `RichTextButton` / `textButton#afc79cd6`):** Flows inline inside prose (`style="link"` allowed ONLY for `type="callback_data"`!).
3. **Framed Bordered Table-Cell CTA Card (`<table bordered><tr><th align="center"><tg-button ...>Label</tg-button></th></tr></table>`):** Embeds `textButton#afc79cd6` directly inside `pageTableCell#34566b6a`!
- **Styles (`richButtonStyle#03c610bd`):** `primary` (`flags:1`), `danger` (`flags:2`), `success` (`flags:4`), `link` (`flags:8`, callback_data only!), or omit for neutral (`flags:0`).
- **Official Attributes (NEVER guess!):** `type="web_app"` and `type="login_url"` use **`url="..."`** (NOT `web_app_url=`/`login_url=`); use `type="switch_inline_query"`, `type="switch_inline_query_current_chat"`, `type="copy_text" text="..."`, and `type="disabled"` (NOT `disabled="true"`!).

## 3. Tables, Live In-Place Edits & Validation
- **Tables:** Use boolean HTML attributes `<table bordered striped compact>` (NEVER `border="1"` or `class=`); max 20 columns; `<th|td colspan rowspan align valign>`; rich `<caption>`.
- **Live In-Place Updates:** Call `POST /editMessageText` with `rich_message: InputRichMessage` (omit `text`!) concurrently with `answerCallbackQuery` (`#636` unlock).
- **Mandatory MCP Validation:** Always validate generated HTML/AST with `validate_telegram_payload(mode="rich-html"|"rich-ast")` before emitting code! See [`rich_interactive_ui_and_buttons_cookbook.md`](../telegram-bot-api/references/rich_interactive_ui_and_buttons_cookbook.md).
