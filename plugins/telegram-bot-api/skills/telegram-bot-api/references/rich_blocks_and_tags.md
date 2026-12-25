# Telegram Rich Blocks & HTML Tags Reference

This reference covers all supported Rich HTML tags and `InputRichBlock` types available in Telegram Bot API 10.x.

---

## 1. Supported Rich HTML Tags Overview

When constructing `rich_message: { html: "..." }`, Telegram supports an extended set of HTML elements far beyond the standard `parse_mode: HTML`:

| Tag Category | HTML Tags | Visual Representation |
| :--- | :--- | :--- |
| **Typography** | `<b>`, `<strong>`, `<i>`, `<em>`, `<u>`, `<ins>`, `<s>`, `<strike>`, `<del>`, `<mark>`, `<sub>`, `<sup>` | Standard inline typography |
| **Headings & Structure** | `<h1>` through `<h6>`, `<p>`, `<footer>`, `<hr/>` | Hierarchical documents and dividers |
| **Code & Preformatted** | `<code>`, `<pre>` | Inline monospaced text and code blocks |
| **Quotations & Pulls** | `<blockquote>`, `<blockquote expandable>`, `<aside><cite>...</cite></aside>` | Standard quotes, collapsibles, and pull quotes |
| **Interactive Collapsibles**| `<details><summary>Title</summary>Body</details>` | Native accordions with open/closed state |
| **Tabular Data** | `<table>`, `<tr>`, `<td>`, `<th>`, `<caption>` | Structured grid/matrix representation |
| **Media Layouts** | `<tg-slideshow>`, `<tg-collage>` | Swipeable multi-image slideshows and photo grids |
| **Geographic Maps** | `<tg-map lat="..." long="..." zoom="..."/>` | Interactive map preview card |
| **Inline Buttons** | `<tg-button-row>`, `<tg-button>` | Rich buttons embedded directly in document flow |
| **Date & Time** | `<tg-time unix="..." format="...">` | Dynamic client-side localized dates and timestamps |
| **AI Draft Indicators** | `<tg-thinking>Thinking...</tg-thinking>` | Animated AI processing indicator (drafts only) |
| **Anchors & References** | `<a name="...">`, `<a href="#...">`, `<tg-reference name="...">` | In-message bookmarks, footnotes, and anchors |
| **Custom Emoji** | `<tg-emoji emoji-id="...">emoji</tg-emoji>` | Custom animated or static Telegram emoji stickers |
| **Spoilers** | `<tg-spoiler>`, `<span class="tg-spoiler">` | Tap-to-reveal obfuscated text |

---

## 2. Exhaustive Tag Syntax & Attribute Specifications

### 2.1 Headings (`<h1>` - `<h6>`) & Paragraphs (`<p>`)
```html
<h1>Main Title (Heading 1 - Largest)</h1>
<p>Introductory paragraph describing the document.</p>
<h2>Section Title (Heading 2)</h2>
<h3>Subsection Title (Heading 3)</h3>
<h4>Minor Heading (Heading 4)</h4>
<h5>Sub-minor Heading (Heading 5)</h5>
<h6>Smallest Heading (Heading 6)</h6>
```
- **Integer Size Mapping (1..6)**:
  - `1`: `<h1>` (Main Title, Largest)
  - `2`: `<h2>` (Section Header)
  - `3`: `<h3>` (Subsection Header)
  - `4`: `<h4>` (Intermediate Header)
  - `5`: `<h5>` (Small Header)
  - `6`: `<h6>` (Compact Header, Smallest)
  - `0`: Standard body text (`<b>...</b>` / `<p>`)
- **Client-Side Rendering Invariant**: In official Telegram clients (Desktop and Mobile), `rich_message.html` containing `<h1>` through `<h6>` triggers client-side CSS font-size scaling, visibly stepping down from H1 (largest) to H6 (smallest).
- **HTML vs AST Contrast**: While `InputRichBlockSectionHeading` (`{"type": "heading", "size": N}`) exists in the wire AST, some clients (e.g. Telegram Desktop) render all AST heading sizes at a uniform font size. Passing `<h1>`..`<h6>` via `rich_message.html` ensures robust, client-rendered font size differentiation.
- **HTML Tag Compatibility**: Standard `sendPhoto` and `sendMessage` methods (using standard `parse_mode: HTML`) reject `<h1>`..`<h6>`. In standard messages, use `<b>` tags directly.
- **AST Text vs HTML Markup Invariant**: Wire AST blocks (`{"type": "heading", "text": ...}`, `{"type": "paragraph", "text": ...}`) accept strictly PURE PLAIN TEXT in their `"text"` field. Telegram Bot API DOES NOT parse HTML tags (e.g. `<b>`, `</i>`, `<a href="...">`) within AST text fields. If HTML tags are passed into AST `"text"`, Telegram renders them as literal text characters. Furthermore, in Right-to-Left (RTL) scripts (e.g. Arabic, Hebrew), unparsed HTML closing tags like `</b>` suffer from Bidirectional Algorithm (bidi) punctuation swapping and visually render as `<b/>` or `<b`>. Always strip or omit HTML markup when supplying text to wire AST blocks.


### 2.2 Interactive Details & Accordions (`<details>`, `<summary>`)
Telegram renders `<details>` as an interactive collapsible section:
```html
<details open>
  <summary>Click to view terms and conditions</summary>
  1. All bots must comply with Telegram API Terms of Service.<br/>
  2. Rate limits must be respected.<br/>
  3. No unsolicited spam.
</details>
```
- **Attributes**:
  - `open` (boolean, optional): If present, the accordion renders expanded by default. If omitted, it renders collapsed.
  - `<summary>`: Defines the persistent title header displayed when collapsed.

### 2.3 Tabular Data (`<table>`)
```html
<table bordered striped compact>
  <caption>Monthly Server Metrics</caption>
  <tr>
    <th colspan="2" align="center" valign="middle">Cluster Overview</th>
    <th align="right">RAM</th>
  </tr>
  <tr>
    <td align="left">node-01</td>
    <td align="center">14%</td>
    <td align="right">2.1 GB</td>
  </tr>
  <tr>
    <td valign="top">node-02</td>
    <td valign="middle">42%</td>
    <td valign="bottom">5.8 GB</td>
  </tr>
</table>
```
- **Official Verbatim HTML Attributes (`core.telegram.org/bots/api`):** Use boolean attributes **`bordered`**, **`striped`**, and **`compact`** directly on `<table>` (NEVER `border="1"` or `class="striped compact"`!).
- **Cell Attributes (`<td>` / `<th>`):** `colspan`, `rowspan`, `align="left|center|right"`, `valign="top|middle|bottom"`.
- **Underlying AST Representation:** `InputRichBlockTable` (`is_bordered`, `is_striped`, `is_compact`, `caption`, `cells: Array<Array<RichBlockTableCell>>`).

### 2.4 Pull Quotes (`<aside>`, `<cite>`)
Used for highlighted editorial quotes or testimonials:
```html
<aside>
  "Simplicity is prerequisite for reliability."
  <cite>Edsger W. Dijkstra</cite>
</aside>
```
- Corresponds to `InputRichBlockPullQuotation`. `<cite>` specifies the author/attribution line.

### 2.5 Blockquotes (`<blockquote>`, `<blockquote expandable>`)
```html
<!-- Static Blockquote -->
<blockquote>
  Standard blockquote for quoting previous messages or context.
</blockquote>

<!-- Expandable Blockquote (Collapsed by default) -->
<blockquote expandable>
  This is a very long blockquote containing multi-line logs or terminal traces.<br/>
  Line 2...<br/>
  Line 3...<br/>
  Clients render a "Show more" button to expand on demand.
</blockquote>
```

### 2.6 Interactive Maps (`<tg-map>`)
```html
<tg-map lat="40.7128" long="-74.0060" zoom="15"/>
```
- Corresponds to `InputRichBlockMap`. Renders an interactive map preview card pointing to the given coordinates.

### 2.7 Media Slideshows & Collages (`<tg-slideshow>`, `<tg-collage>`)
```html
<!-- Slideshow (Swipeable carousel) -->
<tg-slideshow>
  <img src="tg://photo?id=slide_1" />
  <img src="tg://photo?id=slide_2" />
  <video src="tg://video?id=video_intro" />
  <figcaption>Product Showcase 2026<cite>Marketing Dept</cite></figcaption>
</tg-slideshow>

<!-- Collage (Grid mosaic) -->
<tg-collage>
  <img src="tg://photo?id=grid_1" />
  <img src="tg://photo?id=grid_2" />
  <img src="tg://photo?id=grid_3" />
  <figcaption>Photo Grid Event</figcaption>
</tg-collage>
- **Media Spoilers (`has_spoiler`)**:
  - *HTML Mode (`<tg-slideshow>`)*: Telegram's HTML parser currently strips spoiler attributes from items inside `<tg-slideshow>`.
  - *Structured Blocks Mode (`InputRichBlockSlideshow`)*: Passing `"has_spoiler": true` inside each `InputRichBlockPhoto` (`{ "type": "photo", "photo": { "type": "photo", "media": file_id, "has_spoiler": true } }`) natively delivers the full shimmering tap-to-reveal spoiler overlay across every slide in the swipeable carousel!
  - When using structured blocks, format paragraph text using native `RichText` objects (`{ "type": "bold", "text": "..." }`, `{ "type": "code", "text": "..." }`, `{ "type": "blockquote", ... }`) rather than raw HTML markup (`<b>`), preventing literal tag echoes and preserving clean multi-line layouts.
- **Capacity Limit**: A rich message slideshow or collage supports **up to 50 media attachments in total** (photos, videos, animations), vastly exceeding the legacy 10-item limit of standard albums (`sendMediaGroup`).
- For complete architecture, schema, limits, `<figcaption>` + `<cite>`, and multi-language code snippets, see [`carousel_and_slideshow.md`](carousel_and_slideshow.md) and [`send_rich_message.md`](send_rich_message.md).

### 2.8 Embedded Buttons (`<tg-button-row>`, `<tg-button>`, and Inline `<p><tg-button>`)
Telegram Bot API 10.5 supports **both** standalone button rows (`<tg-button-row>` → `pageBlockButtonRow` / `InputRichBlockButtons`) **and** inline text buttons flowing inside paragraphs (`<p>...<tg-button>...</tg-button>...</p>` → `RichTextButton` / `textButton`):
```html
<!-- Standalone button row (1-8 buttons) -->
<tg-button-row align="center">
  <tg-button type="url" style="primary" url="https://t.me/examplebot?start=ref">
    Join Premium
  </tg-button>
  <tg-button type="callback_data" style="danger" data="delete_item_99">
    Delete
  </tg-button>
</tg-button-row>

<!-- Inline text buttons inside a paragraph -->
<p>
  Quick actions:
  <tg-button type="callback_data" style="link" data="refresh_now">Refresh</tg-button>
  <tg-button type="copy_text" text="CODE-2026">Copy Code</tg-button>
</p>
```

#### Button Styles (`style="..."` — omit for default neutral button):
- `primary`: Dominant accent color fill (`bg_primary`).
- `success`: Positive green accent fill (`bg_success`).
- `danger`: Red destructive action fill (`bg_danger`).
- `link`: Borderless text link button (**allowed ONLY for `callback_data` buttons!**).

#### Official Button Types (`type="..."`, Verbatim `core.telegram.org/bots/api`):
| Type | Official Attributes | Description |
| :--- | :--- | :--- |
| `url` | `url="https://..."` or `url="tg://user?id=..."` | Opens external URL or user mention deep link. |
| `callback_data` | `data="..."` (`1–64` UTF-8 bytes) | Emits callback query to bot (only type allowing `style="link"`). |
| `web_app` | **`url="https://..."`** | Launches Telegram Mini App (private chats only). |
| `login_url` | **`url="https://..."`**, `forward-text`, `bot-username`, `request-write-access` | Telegram OAuth Login URL (requires domain via `@BotFather`). |
| `switch_inline_query` | `query="..."` | Opens chat selector with inline query. |
| `switch_inline_query_current_chat` | `query="..."` | Inserts inline query into current chat input. |
| `switch_inline_query_chosen_chat` | `query="..."`, `allow-user-chats`, `allow-bot-chats`, `allow-group-chats`, `allow-channel-chats` | Opens filtered chat selector with inline query. |
| `copy_text` | `text="..."` | Copies text directly to user's clipboard. |
| `disabled` | *(none)* | Inert non-clickable button (`DisabledButton`). |

For full RTL Arabic interactive dashboards, MTProto wire mappings (`pageBlockButtonRow`, `richButtonStyle`, `textButton`), and live in-place updates via `editMessageText(rich_message=...)`, see [`rich_interactive_ui_and_buttons_cookbook.md`](rich_interactive_ui_and_buttons_cookbook.md).

### 2.9 Client-Side Localized Dates (`<tg-time>`)
```html
<tg-time unix="1774886400" format="wDT">Tomorrow at 18:00</tg-time>
```
- Dynamically formats the date on the recipient's device based on their local timezone and language!
- Format pattern: `r|w?[dD]?[tT]?`
  - `r`: Relative ("in 2 hours", "3 days ago").
  - `w`: Day of week ("Monday").
  - `d`: Short date ("18.10.26").
  - `D`: Long date ("October 18, 2026").
  - `t`: Short time ("18:00").
  - `T`: Long time ("18:00:00").

### 2.10 AI Thinking Indicator (`<tg-thinking>`)
```html
<tg-thinking>Analyzing repository dependencies...</tg-thinking>
```
- **Allowed only in `sendRichMessageDraft`!**
- Displays an animated AI thinking shimmer / pill in the draft preview. Recommended emoji sticker set: `https://t.me/addemoji/AIActions`.

---

## 3. Complete List of 24 `InputRichBlock` Types (AST Level)

For bots building structured AST blocks directly in `rich_message.blocks`:

1. **`InputRichBlockParagraph`**: Standard text paragraph (`type: "paragraph"`, `text: RichText`). Corresponding HTML tag: `<p>`.
2. **`InputRichBlockSectionHeading`**: Section heading (`type: "heading"`, `size: 1..6`, `text: RichText`). Corresponding HTML tags: `<h1>` (size 1) through `<h6>` (size 6).
3. **`InputRichBlockPreformatted`**: Monospaced preformatted text block (`type: "pre"`, `text: RichText`, `language: Option<String>`). Corresponding HTML tags: `<pre><code>`.
4. **`InputRichBlockFooter`**: Subtle bottom footer text (`type: "footer"`). Corresponding HTML tag: `<footer>`.
5. **`InputRichBlockDivider`**: Visual horizontal divider rule (`type: "divider"`). Corresponding HTML tag: `<hr/>`.
6. **`InputRichBlockMathematicalExpression`**: LaTeX-formatted mathematical expression (`type: "mathematical_expression"`, `expression: String`). Corresponding HTML tag: `<tg-math-block>`.
7. **`InputRichBlockAnchor`**: In-document anchor target (`type: "anchor"`, `name: String`). Corresponding HTML tag: `<a name="...">`.
8. **`InputRichBlockList`**: Ordered or unordered lists (`type: "list"`, `items: Array<InputRichBlockListItem>`). Corresponding HTML tags: `<ul>`, `<ol>`, `<li>`.
   - Each `InputRichBlockListItem` supports:
     - `blocks`: `Array<InputRichBlock>` (content of the item).
     - `has_checkbox`: `Boolean` (optional, renders an interactive checkbox next to the item).
     - `is_checked`: `Boolean` (optional, checkbox state).
     - `value`: `Integer` (optional, numeric index value for ordered lists).
     - `type`: `String` (optional label type: `"1"` decimal, `"a"` lowercase alpha, `"A"` uppercase alpha, `"i"` lowercase roman, `"I"` uppercase roman).
9. **`InputRichBlockBlockQuotation`**: Standard blockquote (`type: "blockquote"`, `blocks: Array<InputRichBlock>`, `credit: Option<RichText>`). Corresponding HTML tag: `<blockquote>` with `<cite>`.
10. **`InputRichBlockExpandableBlockQuotation`**: Collapsible blockquote (`type: "expandable_blockquote"`, **`blocks: Array<InputRichBlock>`** *(replaced `text` in Bot API 10.5; `RichBlockExpandableBlockQuotation` uses `blocks: Array<RichBlock>`)*, `credit: Option<RichText>`). Corresponding HTML tag: `<blockquote expandable>` with `<cite>`.
11. **`InputRichBlockPullQuotation`**: Editorial centered pull quote (`type: "pullquote"`, `text: RichText`, `credit: Option<RichText>`). Loosely corresponding HTML tag: `<aside>` with `<cite>`.
12. **`InputRichBlockCollage`**: Grid collage layout for photos (`type: "collage"`, `blocks: Array<InputRichBlock>`, `caption: Option<RichBlockCaption>`). Corresponding HTML tag: `<tg-collage>`.
13. **`InputRichBlockSlideshow`**: Horizontal swipeable carousel (`type: "slideshow"`, `blocks: Array<InputRichBlock>`, `caption: Option<RichBlockCaption>`). Corresponding HTML tag: `<tg-slideshow>`.
14. **`InputRichBlockTable`**: Formatted tabular grid (`type: "table"`, `cells: Array<Array<RichBlockTableCell>>`, `is_bordered: bool`, `is_striped: bool`, `is_compact: bool`, `caption: Option<RichText>`). Corresponding HTML tag: `<table>`.
    - Each `RichBlockTableCell` supports:
      - `text`: `RichText` (omitting makes the cell invisible/spacer).
      - `is_header`: `Boolean` (header cell rendering `<th>`).
      - `colspan`: `Integer` (column span > 1).
      - `rowspan`: `Integer` (row span > 1).
      - `align`: `"left"` | `"center"` | `"right"`.
      - `valign`: `"top"` | `"middle"` | `"bottom"`.
15. **`InputRichBlockDetails`**: Collapsible accordion disclosure (`type: "details"`, `summary: RichText`, `blocks: Array<InputRichBlock>`, `is_open: bool`). Corresponding HTML tags: `<details open><summary>...</summary>...</details>`.
16. **`InputRichBlockMap`**: Interactive geographic map card (`type: "map"`, `location: Location`, `zoom: 0..24`, `width: 0..10000`, `height: 0..10000`, `caption: Option<RichBlockCaption>`). Corresponding HTML tag: `<tg-map lat="..." long="..." zoom="..."/>`.
17. **`InputRichBlockButtons`**: Embedded row of 1-8 buttons (`type: "buttons"`, `buttons: Array<RichMessageButton>`, `align: "left" | "center" | "right"`). Corresponding HTML tag: `<tg-button-row>`.
    - Each `RichMessageButton` supports:
      - `text`: `RichText` (plain text, `<tg-emoji>`, `<tg-time>`).
      - `style`: `"danger"` (red), `"success"` (green), `"primary"` (accent blue), `"link"` (borderless, callback only).
      - Action payload: Exactly one of `url`, `callback_data`, `web_app`, `login_url`, `switch_inline_query`, `switch_inline_query_current_chat`.
18. **`InputRichBlockPhoto`**: Embedded photo block (`type: "photo"`, `photo: InputMediaPhoto`, `caption: Option<RichBlockCaption>`).
    - The embedded `photo` (`InputMediaPhoto`) supports `has_spoiler: bool` (shimmering tap-to-reveal spoiler animation).
    - Response AST object is `RichBlockPhoto` with `has_spoiler: True`.
    - Corresponding HTML tag: `<img>` (references `tg://photo?id=...`).
19. **`InputRichBlockVideo`**: Embedded video block (`type: "video"`, `video: InputMediaVideo`, `caption: Option<RichBlockCaption>`).
    - The embedded `video` (`InputMediaVideo`) supports `has_spoiler: bool` and `supports_streaming: bool`.
    - Response AST object is `RichBlockVideo` with `has_spoiler: True`.
    - Corresponding HTML tag: `<video>` (references `tg://video?id=...`).
20. **`InputRichBlockAnimation`**: Embedded GIF/animation block (`type: "animation"`, `animation: InputMediaAnimation`).
    - Supports `has_spoiler: bool`.
    - Corresponding HTML tag: `<video>`.
21. **`InputRichBlockAudio`**: Embedded music track block (`type: "audio"`, `audio: InputMediaAudio`, `caption: Option<RichBlockCaption>`). Corresponding HTML tag: `<audio>`.
22. **`InputRichBlockDocument`**: Embedded document file block (`type: "document"`, `document: InputMediaDocument`, `caption: Option<RichBlockCaption>`). Corresponding HTML tag: `<tg-document>`.
23. **`InputRichBlockVoiceNote`**: Embedded voice note block (`type: "voice_note"`, `voice_note: InputMediaVoiceNote`, `caption: Option<RichBlockCaption>`). Corresponding HTML tag: `<audio>`.
24. **`InputRichBlockThinking`**: AI generation placeholder (`type: "thinking"`, `text: RichText`). Allowed **only** in `sendRichMessageDraft`. Corresponding HTML tag: `<tg-thinking>`.

---

## 3.1 All 27 `RichText` Entities (Inline Level)

In Rich Messages, formatted text is represented as `RichText`, which can be a plain `String`, an `Array<RichText>`, or any of the following 27 specialized entity types:

| RichText Entity | Underlying HTML / Representation | Key Properties |
| :--- | :--- | :--- |
| `RichTextBold` | `<b>`, `<strong>` | Bold visual weight |
| `RichTextItalic` | `<i>`, `<em>` | Italic font slant |
| `RichTextUnderline` | `<u>`, `<ins>` | Text underline |
| `RichTextStrikethrough`| `<s>`, `<strike>`, `<del>` | Crossed-out text line |
| `RichTextSpoiler` | `<tg-spoiler>` | Concealed text tap-to-reveal |
| `RichTextDateTime` | `<tg-time unix="..." format="...">` | `unix_time: i64`, `date_time_format: String` |
| `RichTextTextMention` | `<a href="tg://user?id=...">` | Mention user by integer ID without username |
| `RichTextSubscript` | `<sub>` | Lower-baseline micro text |
| `RichTextSuperscript` | `<sup>` | Upper-baseline micro text |
| `RichTextMarked` | `<mark>` | Highlighted text background |
| `RichTextCode` | `<code>` | Inline monospaced font |
| `RichTextCustomEmoji` | `<tg-emoji emoji-id="...">` | Custom animated/static emoji sticker |
| `RichTextMathematicalExpression` | `<tg-math-block>` | Inline LaTeX equation |
| `RichTextUrl` | `<a href="https://...">` | Standard external hyperlink |
| `RichTextEmailAddress`| `<a href="mailto:...">` | Inline mailto link |
| `RichTextPhoneNumber` | `<a href="tel:...">` | Inline tap-to-call phone number |
| `RichTextBankCardNumber`| Automatic entity detection | Bank card number tap-to-copy formatting |
| `RichTextTonAddress` | Automatic entity detection | **Bot API 10.4+**: TON blockchain wallet/contract address |
| `RichTextMention` | `@username` | Username reference |
| `RichTextHashtag` | `#tag` | Clickable searchable hashtag |
| `RichTextCashtag` | `$USD` | Financial instrument cashtag |
| `RichTextBotCommand` | `/start` | Bot command invocation |
| `RichTextButton` | Embedded text button | Inline clickable element inside formatted text |
| `RichTextAnchor` | `<a name="ch1">` | Anchor declaration point (`name: String`) |
| `RichTextAnchorLink` | `<a href="#ch1">` | Link to anchor. **Empty string `href="#"` returns to top of message!** |
| `RichTextReference` | `<tg-reference name="r1">` | Footnote or reference marker declaration |
| `RichTextReferenceLink`| `<a href="#r1">` | Clickable link pointing to reference declaration |

---

## 4. Interactive Rich Settings & Control Panels Architecture

Bots can leverage `sendRichMessage` to construct native, beautiful in-chat control panels, configuration menus, and dashboards with colored buttons and status callouts.

### 4.1 Section Headings Hierarchy (`<h1>` - `<h6>`):
In rich messages, heading sizes correspond directly to `InputRichBlockSectionHeading`:
- `<h1>`: Size 1 (Largest, Primary Page Title)
- `<h2>`: Size 2 (Major Section Header)
- `<h3>`: Size 3 (Subsection Header)
- `<h4>`: Size 4 (Widget Title)
- `<h5>`: Size 5 (Field Group Header)
- `<h6>`: Size 6 (Smallest, Micro Header)
- Regular paragraph text: `<p>` (or plain un-tagged body text separated by `<br/>`).

### 4.2 Status Callouts & Feedback Boxes (`<blockquote>`):
Telegram renders `<blockquote>` as a rounded container card with an accent bar and native quotation marks (`❞`):
```html
<b>- Settings: Text Formatting</b><br/>
<blockquote>
  Configuration saved successfully! You may select another option below.
</blockquote>
```

### 4.3 Colored Button State Mapping:
Use button styles in `<tg-button>` to represent interactive states:

| UI State | Attribute | Visual Color | UX Convention |
| :--- | :--- | :--- | :--- |
| **Active / Selected** | `style="success"` | **Green** | Marks the currently active selection (e.g. `✓ H4`). |
| **Destructive / Back** | `style="danger"` | **Red / Terracotta** | Navigation return (`« Back »`) or reset actions. |
| **Default / Selectable**| `style="primary"` | **Blue / Accent** | Standard selectable choices (`H1`, `H2`, etc.). |
| **Ghost / Hyperlink** | `style="link"` | **Borderless Text** | Subtle secondary options (allowed for callback buttons). |
| **Disabled / Locked** | `type="disabled"` | **Dimmed / Inactive** | Unavailable actions (`DisabledButton`, no `disabled="true"` attr!). |

### 4.4 Complete Production Control Panel Example:
```html
<b>- User ID Card Settings</b><br/>
<blockquote>
  Formatting updated. Tap any heading tier to preview:
</blockquote>

<tg-button-row align="center">
  <tg-button type="callback_data" style="primary" data="set_fmt_default">
    Normal (Paragraph)
  </tg-button>
</tg-button-row>

<tg-button-row align="center">
  <tg-button type="callback_data" style="primary" data="set_fmt_h1">H1</tg-button>
  <tg-button type="callback_data" style="primary" data="set_fmt_h2">H2</tg-button>
</tg-button-row>

<tg-button-row align="center">
  <tg-button type="callback_data" style="primary" data="set_fmt_h3">H3</tg-button>
  <tg-button type="callback_data" style="success" data="set_fmt_h4">✓ H4</tg-button>
</tg-button-row>

<tg-button-row align="center">
  <tg-button type="callback_data" style="primary" data="set_fmt_h5">H5</tg-button>
  <tg-button type="callback_data" style="primary" data="set_fmt_h6">H6</tg-button>
</tg-button-row>

<tg-button-row align="center">
  <tg-button type="callback_data" style="danger" data="menu_return">
    « Back «
  </tg-button>
</tg-button-row>
```

