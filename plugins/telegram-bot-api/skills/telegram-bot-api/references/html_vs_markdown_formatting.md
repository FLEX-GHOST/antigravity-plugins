# HTML vs MarkdownV2 Formatting Architecture & Rules

This document provides a comprehensive comparison of Telegram Bot API formatting engines, escaping rules, entity nesting restrictions, and whitespace semantics.

---

## 1. The Four Formatting Modes Compared

Telegram Bot API supports four formatting modes across various endpoints:

| Feature | Standard HTML (`parse_mode: HTML`) | Rich HTML (`sendRichMessage`) | MarkdownV2 (`parse_mode: MarkdownV2`) | Legacy Markdown (`parse_mode: Markdown`) |
| :--- | :--- | :--- | :--- | :--- |
| **Target Methods** | `sendMessage`, `sendPhoto`, etc. | `sendRichMessage`, `sendRichMessageDraft` | `sendMessage`, `sendPhoto`, etc. | *Deprecated / Legacy only* |
| **Line Break Syntax** | Raw `\n` or `\r\n` | `<br/>` or `<p>` | Raw `\n` or `\r\n` | Raw `\n` |
| **Invalid Tag Handling**| Rejects entire message (400 Bad Request) | Lenient HTML parsing | Rejects on unescaped symbols | Rejects on syntax errors |
| **Nesting Support** | Yes (restricted) | Full HTML tree | Yes (restricted) | No (flat only) |
| **Blockquotes** | `<blockquote>` | `<blockquote>`, `<aside>` | `>text` | Not supported |
| **Expandable Quotes** | `<blockquote expandable>` | `<blockquote expandable>` | `**>text||` | Not supported |
| **Custom Emoji** | `<tg-emoji emoji-id="...">` | `<tg-emoji emoji-id="...">` | `![emoji](tg://emoji?id=...)` | Not supported |
| **Local Time Tag** | `<tg-time unix="..." format="...">` | `<tg-time unix="..." format="...">` | Via MessageEntity | Not supported |
| **Collages / Slides** | Not supported | `<tg-collage>`, `<tg-slideshow>` | Not supported | Not supported |
| **Tables & Accordions**| Not supported | `<table>`, `<details>` | Not supported | Not supported |
| **Inline Buttons** | Keyboard markup only | Embedded `<tg-button>` | Keyboard markup only | Keyboard markup only |

---

## 2. The Line-Break Dilemma (`\n` vs `<br/>`)

The most common source of formatting bugs across Telegram bots is treating `sendRichMessage` like `sendMessage(parse_mode="HTML")`:

### 🚨 Critical Behavioral Contrast:

1. **Standard `parse_mode: "HTML"`**:
   ```html
   <!-- VALID in sendMessage -->
   <b>Title</b>\n• Item 1\n• Item 2
   ```
   - Raw `\n` creates a line break.
   - If you send `<br>` or `<br/>`, **Telegram returns an error**:
     `Bad Request: can't parse entities: Unsupported start tag "br"`!

2. **Rich HTML (`sendRichMessage`)**:
   ```html
   <!-- COLLAPSES IN sendRichMessage -->
   <b>Title</b>\n• Item 1\n• Item 2
   <!-- Renders as: "Title • Item 1 • Item 2" on a single horizontal line! -->

   <!-- CORRECT for sendRichMessage -->
   <b>Title</b><br/>• Item 1<br/>• Item 2
   <!-- Renders on separate lines cleanly -->
   ```
   - In `sendRichMessage`, the HTML parser strictly complies with web HTML specs: literal `\n` characters are collapsed into a single space `" "`.
   - `<br/>` or `<p>` is **mandatory** for line breaks.

---

## 3. Escaping Specifications

### 3.1 HTML Escaping Protocol
In both standard HTML and Rich HTML:
All `<`, `>`, and `&` symbols that are not part of an intended tag or entity must be escaped:

| Character | Replacement Entity |
| :--- | :--- |
| `<` | `&lt;` |
| `>` | `&gt;` |
| `&` | `&amp;` |
| `"` | `&quot;` (only strictly required in attribute values) |

> [!NOTE]
> Numerical HTML entities (e.g. `&#65;` or `&#x41;`) are supported, but named entities are strictly limited to `&lt;`, `&gt;`, `&amp;`, and `&quot;`. Do not use `&nbsp;`, `&copy;`, etc.

### 3.2 MarkdownV2 Escaping Protocol
MarkdownV2 requires strict character escaping to prevent parsing failures:

#### The 18 Reserved Characters:
The following 18 characters **must be preceded by a backslash `\`** in all regular text:
```text
_ * [ ] ( ) ~ ` > # + - = | { } . !
```

#### Contextual Escaping Exceptions:
1. **Inside `pre` and `code` blocks**:
   - Only backtick `` ` `` and backslash `\` must be escaped.
   - All other 16 special characters do NOT need to be escaped inside code blocks!
2. **Inside URL parentheses of inline links `[...]()` and emojis `![...](...)`**:
   - Only closing parenthesis `)` and backslash `\` must be escaped.
3. **The `italic` vs `underline` Ambiguity**:
   - In MarkdownV2, `__` is greedily interpreted from left-to-right as `underline`.
   - To combine italic and underline, do not write `___text___`.
   - Instead, insert an empty bold separator:
     ```markdown
     ___italic underline_**__
     ```

---

## 4. Entity Nesting Rules & Restrictions

Telegram Bot API enforces strict mathematical nesting invariants:

1. **No Intersecting Boundaries**:
   If entity $A$ and entity $B$ share any characters, one must be fully enclosed inside the other:
   - ✅ Correct: `<b>bold <i>italic</i> bold</b>`
   - ❌ Illegal: `<b>bold <i>italic</b> bold</i>`

2. **Universal Nesting Containers**:
   `bold`, `italic`, `underline`, `strikethrough`, and `spoiler` entities can contain and be contained by any other entity, **except `pre` and `code`**.

3. **Monospaced Isolation (`code` and `pre`)**:
   - `pre` and `code` cannot contain any formatting tags inside them.
   - Programming language can only be specified for `pre` (via `<pre><code class="language-python">...</code></pre>`).
   - Standalone `<code>` tags cannot specify a language.

4. **Blockquote Nesting Prohibition**:
   - `blockquote` and `expandable_blockquote` **cannot be nested inside each other** or inside another blockquote.
   - In Rich HTML, a blockquote can contain paragraphs, lists, and formatted text, but never another `<aside>` or `<blockquote>`.

5. **Disallowed Combinations**:
   - Inline URLs, mentions, custom emojis, and date-times cannot contain each other.

---

## 5. Complete Syntax Quick Reference Table

| Feature | Standard HTML | Rich HTML | MarkdownV2 |
| :--- | :--- | :--- | :--- |
| **Bold** | `<b>text</b>` or `<strong>` | Same | `*text*` |
| **Italic** | `<i>text</i>` or `<em>` | Same | `_text_` |
| **Underline** | `<u>text</u>` or `<ins>` | Same | `__text__` |
| **Strikethrough** | `<s>text</s>`, `<strike>`, `<del>` | Same | `~text~` |
| **Spoiler** | `<tg-spoiler>text</tg-spoiler>` | Same | `\|\|text\|\|` |
| **Inline Code** | `<code>let x = 1;</code>` | Same | `` `let x = 1;` `` |
| **Code Block** | `<pre><code class="language-rust">...</code></pre>` | Same | ````rust\n...\n```` |
| **Blockquote** | `<blockquote>quote</blockquote>` | Same | `>quote line 1\n>quote line 2` |
| **Expandable Quote** | `<blockquote expandable>...</blockquote>` | Same | `**>line 1\n>line 2\|\|` |
| **Inline Link** | `<a href="https://example.com">Link</a>` | Same | `[Link](https://example.com)` |
| **User Mention** | `<a href="tg://user?id=123">User</a>` | Same | `[User](tg://user?id=123)` |
| **Custom Emoji** | `<tg-emoji emoji-id="...">👍</tg-emoji>` | Same | `![👍](tg://emoji?id=...)` |
| **Date / Time** | `<tg-time unix="1700" format="wDT">...</tg-time>` | Same | MessageEntity `date_time` |
| **Collapsible** | *Not Supported* | `<details><summary>T</summary>B</details>` | *Not Supported* |
| **Table** | *Not Supported* | `<table>...</table>` | *Not Supported* |
| **Slideshow** | *Not Supported* | `<tg-slideshow>...</tg-slideshow>` | *Not Supported* |
| **Collage** | *Not Supported* | `<tg-collage>...</tg-collage>` | *Not Supported* |
| **Button Row** | *ReplyMarkup only* | `<tg-button-row>...</tg-button-row>` | *ReplyMarkup only* |
| **AI Thinking** | *Not Supported* | `<tg-thinking>...</tg-thinking>` (draft) | *Not Supported* |

---

## 6. User Mentions, Zero-Width Unicode Sanitization & Safe Delimiters

### 6.1 The Invisible Mention Trap
Telegram allows mentioning users without a public username using inline mention links:
- Standard HTML: `<a href="tg://user?id={user_id}">{escaped_name}</a>`
- MarkdownV2: `[{escaped_name}](tg://user?id={user_id})`

#### The Problem:
Many Telegram accounts use zero-width Unicode characters (invisible code points) in their display names:
- Zero-width space (`\u{200B}`)
- Zero-width non-joiner (`\u{200C}`)
- Zero-width joiner (`\u{200D}`)
- Directional marks & embeddings (`\u{200E}`, `\u{200F}`, `\u{202A}`..`\u{202E}`)
- Invisible formatting marks (`\u{2060}`..`\u{206F}`)
- Byte order mark / Zero-width no-break space (`\u{FEFF}`)

When a bot formats an inline mention using an unsanitized display name:
```html
<a href="tg://user?id=123456789">&#x200B;</a>
```
The anchor tag contains zero visible width. If multiple mentions are joined with delimiters:
```html
<a href="tg://user?id=111">Alice</a>, <a href="tg://user?id=222">&#x200B;</a>, <a href="tg://user?id=333">Bob</a>
```
The client displays:
`Alice, , Bob` (an unsightly dangling comma with an invisible click target). If multiple sequential accounts have invisible names, it renders as `, , ,`.

### 6.2 The Production Sanitization Standard
To guarantee clean typography and prevent broken or invisible mentions:
1. **Filter Invisible Code Points**:
   Remove all Unicode format controls (`Cf`), zero-width code points (`\u{200B}`..`\u{200F}`, `\u{202A}`..`\u{202E}`, `\u{2060}`..`\u{206F}`, `\u{FEFF}`), and non-printable control characters.
2. **Trim Whitespace**:
   Trim remaining leading and trailing spaces.
3. **Safe Visible Fallback**:
   - If the sanitized name is non-empty: use the sanitized name.
   - Else if the user possesses a public `username`: use `@{username}`.
   - Else: fallback to a localized neutral visible label (e.g., `"User"` or `"عضو"`).
   - Under no circumstance should a bot emit an empty anchor tag `<a href="tg://user?id=..."></a>`.
4. **HTML Escaping**:
   Always escape `<` (`&lt;`), `>` (`&gt;`), and `&` (`&amp;`) in the sanitized name.

### 6.3 Delimiter Joining Standard
When generating a batch or list of user mentions:
- **Prohibited**: Postfixing delimiters to individual items (e.g. `text += mention + " ,"`) which causes trailing punctuation or orphan commas when lists wrap.
- **Mandatory**: Collect all formatted mention strings into a list and combine via deterministic vector joining:
  - Western / Latin: `mentions.join(", ")`
  - Arabic: `mentions.join(" ، ")`

