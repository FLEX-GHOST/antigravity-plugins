import zlib from "node:zlib";

const OFFICIAL_NAMED_ENTITIES = new Set([
  "lt", "gt", "amp", "quot", "apos", "nbsp", "hellip",
  "mdash", "ndash", "lsquo", "rsquo", "ldquo", "rdquo"
]);

const VALID_BUTTON_TYPES = new Set([
  "url", "callback_data", "web_app", "login_url",
  "switch_inline_query", "switch_inline_query_current_chat",
  "switch_inline_query_chosen_chat", "copy_text", "disabled"
]);

const VALID_BUTTON_STYLES = new Set(["primary", "success", "danger", "link"]);

function validateRichHtml(html, isDraft = false) {
  const src = String(html || "");
  const errors = [];
  const warnings = [];
  const mtprotoDetected = new Set();

  const charCount = [...src].length;
  const byteCount = Buffer.byteLength(src, "utf8");
  if (charCount > 32768) {
    errors.push(`Rich HTML length (${charCount} chars) exceeds Telegram 32,768-char limit.`);
  }

  // Named HTML entity verification
  for (const m of src.matchAll(/&([a-zA-Z][a-zA-Z0-9]+);/g)) {
    if (!OFFICIAL_NAMED_ENTITIES.has(m[1])) {
      errors.push(`Unsupported named HTML entity '&${m[1]};'. Official Rich HTML allows ONLY: ${[...OFFICIAL_NAMED_ENTITIES].map((e) => `&${e};`).join(", ")} (or numeric entities).`);
    }
  }

  // Legacy table syntax check
  for (const m of src.matchAll(/<table([^>]*)>/gi)) {
    mtprotoDetected.add("pageBlockTable");
    const attrs = m[1];
    if (/\bborder\s*=/i.test(attrs) || /\bclass\s*=/i.test(attrs)) {
      errors.push(`Invalid <table> attributes '${attrs.trim()}'. Official Rich HTML uses boolean attributes: <table bordered striped compact>.`);
    }
  }

  // Count max table columns
  for (const row of src.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    let cols = 0;
    for (const cell of row[1].matchAll(/<t[dh]\b([^>]*)>/gi)) {
      const cs = cell[1].match(/colspan\s*=\s*["']?(\d+)["']?/i);
      cols += cs ? Number(cs[1]) : 1;
    }
    if (cols > 20) errors.push(`Table row has ${cols} columns (Telegram hard limit is 20 columns).`);
  }

  // <tg-thinking> draft-only rule
  if (/<tg-thinking\b/i.test(src)) {
    mtprotoDetected.add("pageBlockThinking");
    if (!isDraft) {
      errors.push("`<tg-thinking>` is allowed ONLY inside `sendRichMessageDraft`, NOT persistent `sendRichMessage`.");
    }
  }

  // Detect standard blocks -> MTProto constructors
  for (const hm of src.matchAll(/<h([1-6])(?=[\s>])/gi)) mtprotoDetected.add(`pageBlockHeading${hm[1]}`);
  if (/<blockquote(?=[\s>])[^>]*\bexpandable\b/i.test(src)) mtprotoDetected.add("pageBlockBlockquote(collapsed=true)");
  else if (/<blockquote(?=[\s>])/i.test(src)) mtprotoDetected.add("pageBlockBlockquote(collapsed=false)");
  if (/<details(?=[\s>])/i.test(src)) mtprotoDetected.add("pageBlockDetails");
  if (/<[uo]l(?=[\s>])/i.test(src)) mtprotoDetected.add("pageBlockList");
  if (/<footer(?=[\s>])/i.test(src)) mtprotoDetected.add("pageBlockFooter");
  if (/<tg-slideshow(?=[\s>])/i.test(src)) mtprotoDetected.add("pageBlockSlideshow");
  if (/<tg-collage(?=[\s>])/i.test(src)) mtprotoDetected.add("pageBlockCollage");
  if (/<tg-map(?=[\s>])/i.test(src)) mtprotoDetected.add("pageBlockMap");

  // Validate <tg-button-row> rows (1..8 buttons each)
  let rowCount = 0;
  for (const rowM of src.matchAll(/<tg-button-row([^>]*)>([\s\S]*?)<\/tg-button-row>/gi)) {
    rowCount++;
    mtprotoDetected.add("pageBlockButtonRow");
    const rowAttrs = rowM[1];
    const alignM = rowAttrs.match(/align\s*=\s*["']([^"']+)["']/i);
    if (alignM && !["left", "center", "right"].includes(alignM[1])) {
      errors.push(`Invalid <tg-button-row align="${alignM[1]}">. Must be 'left', 'center', or 'right'.`);
    }
    const btns = [...rowM[2].matchAll(/<tg-button(?=[\s>])/gi)].length;
    if (btns < 1 || btns > 8) {
      errors.push(`<tg-button-row> #${rowCount} has ${btns} buttons (official limit: 1–8 buttons per row).`);
    }
  }

  // Detect inline text buttons inside <p> or framed card buttons inside <th>/<td>
  if (/<p(?=[\s>])[^>]*>[\s\S]*?<tg-button(?=[\s>])/i.test(src)) {
    mtprotoDetected.add("RichTextButton(textButton)");
  }
  if (/<t[hd](?=[\s>])[^>]*>[\s\S]*?<tg-button(?=[\s>])/i.test(src)) {
    mtprotoDetected.add("pageTableCell(textButton)");
  }

  // Validate every <tg-button> (strictly excluding <tg-button-row>!)
  let buttonCount = 0;
  for (const btnM of src.matchAll(/<tg-button(?=[\s>])([^>]*)>([\s\S]*?)<\/tg-button>/gi)) {
    buttonCount++;
    mtprotoDetected.add("pageButton");
    const attrs = btnM[1];
    const inner = btnM[2];
    const typeM = attrs.match(/\btype\s*=\s*["']([^"']+)["']/i);
    const styleM = attrs.match(/\bstyle\s*=\s*["']([^"']+)["']/i);
    const dataM = attrs.match(/\bdata\s*=\s*["']([^"']*)["']/i);
    const urlM = attrs.match(/\burl\s*=\s*["']([^"']*)["']/i);
    const textM = attrs.match(/\btext\s*=\s*["']([^"']*)["']/i);

    if (/\bweb_app_url\s*=/i.test(attrs)) errors.push(`Button #${buttonCount}: invalid 'web_app_url' attribute — use official 'url="..."' with type="web_app".`);
    if (/\blogin_url\s*=/i.test(attrs)) errors.push(`Button #${buttonCount}: invalid 'login_url' attribute — use official 'url="..."' with type="login_url".`);
    if (/\bdisabled\s*=\s*["']true["']/i.test(attrs)) errors.push(`Button #${buttonCount}: invalid 'disabled="true"' — use official 'type="disabled"'.`);

    const bType = typeM ? typeM[1] : "";
    if (!bType) {
      errors.push(`Button #${buttonCount}: missing required 'type="..."' attribute.`);
    } else if (!VALID_BUTTON_TYPES.has(bType)) {
      errors.push(`Button #${buttonCount}: invalid type="${bType}". Valid: ${[...VALID_BUTTON_TYPES].join(", ")}.`);
    }

    if (styleM) {
      const st = styleM[1];
      if (!VALID_BUTTON_STYLES.has(st)) {
        errors.push(`Button #${buttonCount}: invalid style="${st}". Valid: primary, success, danger, link (or omit for neutral).`);
      } else {
        mtprotoDetected.add(`richButtonStyle(${st})`);
        if (st === "link" && bType !== "callback_data") {
          errors.push(`Button #${buttonCount}: style="link" is permitted ONLY for type="callback_data" (found type="${bType}").`);
        }
      }
    }

    if (bType === "callback_data") {
      if (!dataM || !dataM[1]) {
        errors.push(`Button #${buttonCount}: type="callback_data" requires non-empty data="..." (1–64 UTF-8 bytes).`);
      } else {
        const db = Buffer.byteLength(dataM[1], "utf8");
        if (db < 1 || db > 64) {
          errors.push(`Button #${buttonCount}: callback_data "${dataM[1]}" is ${db} UTF-8 bytes (must be 1–64 bytes).`);
        }
      }
    }
    if ((bType === "url" || bType === "web_app" || bType === "login_url") && (!urlM || !urlM[1])) {
      errors.push(`Button #${buttonCount}: type="${bType}" requires url="...".`);
    }
    if (bType === "copy_text" && (!textM || !textM[1])) {
      errors.push(`Button #${buttonCount}: type="copy_text" requires text="...".`);
    }
    if (/<(?!\/?(?:tg-emoji|tg-time|img)\b)[a-z]/i.test(inner)) {
      warnings.push(`Button #${buttonCount}: button label may contain ONLY plain text, <tg-emoji>, and <tg-time>.`);
    }
    if (/<tg-emoji\b[^>]*>[^<]*<\/tg-emoji>\s*[\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u.test(inner)) {
      warnings.push(`Button #${buttonCount}: plain Unicode emoji placed directly next to <tg-emoji> (violates Zero Duplicate Emoji Exclusivity).`);
    }
  }

  return {
    mode: "rich-html",
    valid: errors.length === 0,
    stats: { chars: charCount, maxChars: 32768, utf8Bytes: byteCount, buttonRows: rowCount, buttons: buttonCount },
    mtprotoConstructors: [...mtprotoDetected],
    errors,
    warnings
  };
}

function validateRichAst(ast) {
  const errors = [];
  const warnings = [];
  if (!ast || typeof ast !== "object") {
    return { mode: "rich-ast", valid: false, errors: ["Parameter 'ast' must be an InputRichMessage JSON object."], warnings };
  }
  const modesPresent = ["html", "markdown", "blocks"].filter((k) => ast[k] !== undefined && ast[k] !== null);
  if (modesPresent.length !== 1) {
    errors.push(`InputRichMessage must set EXACTLY ONE of 'html', 'markdown', or 'blocks' (found: ${modesPresent.join(", ") || "none"}).`);
  }
  const blocks = Array.isArray(ast.blocks) ? ast.blocks : [];
  let totalBlocks = 0;
  const actionFields = [
    "url", "callback_data", "web_app", "login_url",
    "switch_inline_query", "switch_inline_query_current_chat",
    "switch_inline_query_chosen_chat", "copy_text", "disabled"
  ];

  function walk(list, depth) {
    if (depth > 16) errors.push(`Block nesting depth (${depth}) exceeds Telegram's 16-level limit.`);
    for (const b of list) {
      totalBlocks++;
      if (!b || typeof b !== "object" || !b.type) {
        errors.push(`Block #${totalBlocks} missing required 'type' discriminator.`);
        continue;
      }
      if (b.type === "expandable_blockquote" && b.text !== undefined && !Array.isArray(b.blocks)) {
        errors.push("Bot API 10.5 breaking change: InputRichBlockExpandableBlockQuotation uses 'blocks: Array<InputRichBlock>', NOT 'text'!");
      }
      if (b.type === "buttons") {
        const btns = Array.isArray(b.buttons) ? b.buttons : [];
        if (btns.length < 1 || btns.length > 8) errors.push(`InputRichBlockButtons has ${btns.length} buttons (must be 1–8).`);
        if (b.align && !["left", "center", "right"].includes(b.align)) errors.push(`Invalid buttons align '${b.align}'.`);
        for (const btn of btns) {
          const setActions = actionFields.filter((f) => btn[f] !== undefined);
          if (setActions.length !== 1) errors.push(`RichMessageButton must specify EXACTLY ONE action field (found: ${setActions.join(", ") || "none"}).`);
          if (btn.style && !VALID_BUTTON_STYLES.has(btn.style)) errors.push(`Invalid RichMessageButton style '${btn.style}'.`);
          if (btn.style === "link" && !btn.callback_data) errors.push("RichMessageButton style='link' is allowed ONLY with callback_data.");
          if (btn.callback_data !== undefined) {
            const len = Buffer.byteLength(String(btn.callback_data), "utf8");
            if (len < 1 || len > 64) errors.push(`callback_data '${btn.callback_data}' is ${len} UTF-8 bytes (must be 1–64).`);
          }
        }
      }
      if (b.type === "table" && Array.isArray(b.cells)) {
        for (const row of b.cells) {
          const cols = Array.isArray(row) ? row.reduce((acc, c) => acc + (Number(c?.colspan) || 1), 0) : 0;
          if (cols > 20) errors.push(`Table row spans ${cols} columns (limit: 20).`);
        }
      }
      if (Array.isArray(b.blocks)) walk(b.blocks, depth + 1);
      if (Array.isArray(b.items)) {
        for (const it of b.items) if (Array.isArray(it?.blocks)) walk(it.blocks, depth + 1);
      }
    }
  }
  walk(blocks, 1);
  if (totalBlocks > 500) errors.push(`Total blocks (${totalBlocks}) exceeds Telegram limit of 500.`);

  return {
    mode: "rich-ast",
    valid: errors.length === 0,
    stats: { topLevelBlocks: blocks.length, totalBlocks, maxBlocks: 500, isRtl: Boolean(ast.is_rtl) },
    errors,
    warnings
  };
}

function validateWidgetHtml(html) {
  const src = String(html || "");
  const rawBuf = Buffer.from(src, "utf8");
  const zBuf = zlib.deflateSync(rawBuf, { level: 9 }); // RFC 1950 zlib-9 (exact Telegram format!)
  const errors = [];
  const warnings = [];
  if (rawBuf.length > 32768) errors.push(`Raw UTF-8 size (${rawBuf.length} B) exceeds 32,768 B (32 KiB) limit -> INPUT_MEDIA_WIDGET_TOO_LARGE.`);
  if (zBuf.length > 4096) errors.push(`RFC 1950 zlib-9 size (${zBuf.length} B) exceeds 4,096 B (4 KiB) limit -> INPUT_MEDIA_WIDGET_TOO_LARGE.`);
  if (/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\b/i.test(src)) {
    errors.push("Zero-network sandbox violation: external network APIs (fetch/XHR/WebSocket) are blocked inside Mini-HTML widgets.");
  }
  if (/(?:src|href)\s*=\s*["']https?:\/\//i.test(src)) {
    errors.push("Zero-network sandbox violation: external http(s):// asset URLs are blocked — embed inline data: URIs or inline SVG only.");
  }
  return {
    mode: "widget-html",
    valid: errors.length === 0,
    compression: "RFC 1950 zlib level 9 (2-byte header + Adler-32 trailer)",
    rawBytes: rawBuf.length,
    rawLimitBytes: 32768,
    rawHeadroomBytes: 32768 - rawBuf.length,
    zlib9Bytes: zBuf.length,
    zlib9LimitBytes: 4096,
    zlib9HeadroomBytes: 4096 - zBuf.length,
    compressionRatio: rawBuf.length ? +(zBuf.length / rawBuf.length).toFixed(3) : 0,
    errors,
    warnings
  };
}

const RESERVED_TME_SUBDOMAINS = new Set([
  "addemoji", "addlist", "addstickers", "addstyle", "addtheme", "auction", "auth",
  "boost", "call", "confirmphone", "contact", "giftcode", "invoice", "joinchat",
  "login", "m", "nft", "proxy", "setlanguage", "share", "socks", "web",
  "a", "k", "z", "www"
]);

const KEEP_LEADING_ZERO_CC = new Set(["39", "378", "225", "229", "241", "242"]);

// Compact ITU-T E.164 calling codes (code -> [country, minNsn, maxNsn])
const ITU_E164_PLANS = {
  "1": ["US/CA/NANP", 10, 10], "7": ["RU/KZ", 10, 10],
  "20": ["EG", 9, 10], "27": ["ZA", 9, 9], "30": ["GR", 10, 10], "31": ["NL", 9, 9],
  "32": ["BE", 8, 9], "33": ["FR", 9, 9], "34": ["ES", 9, 9], "36": ["HU", 8, 9],
  "39": ["IT", 6, 11], "40": ["RO", 9, 9], "41": ["CH", 9, 9], "43": ["AT", 7, 13],
  "44": ["GB", 9, 10], "45": ["DK", 8, 8], "46": ["SE", 7, 10], "47": ["NO", 8, 8],
  "48": ["PL", 9, 9], "49": ["DE", 6, 13], "51": ["PE", 8, 9], "52": ["MX", 10, 10],
  "53": ["CU", 8, 8], "54": ["AR", 10, 11], "55": ["BR", 10, 11], "56": ["CL", 9, 9],
  "57": ["CO", 10, 10], "58": ["VE", 10, 10], "60": ["MY", 8, 10], "61": ["AU", 9, 9],
  "62": ["ID", 8, 12], "63": ["PH", 9, 10], "64": ["NZ", 8, 10], "65": ["SG", 8, 8],
  "66": ["TH", 8, 9], "81": ["JP", 9, 10], "82": ["KR", 9, 11], "84": ["VN", 9, 10],
  "86": ["CN", 10, 11], "90": ["TR", 10, 10], "91": ["IN", 10, 10], "92": ["PK", 10, 10],
  "93": ["AF", 9, 9], "94": ["LK", 9, 9], "95": ["MM", 8, 10], "98": ["IR", 10, 10],
  "212": ["MA", 9, 9], "213": ["DZ", 8, 9], "216": ["TN", 8, 8], "218": ["LY", 9, 10],
  "225": ["CI", 8, 10], "229": ["BJ", 8, 10], "234": ["NG", 10, 10], "241": ["GA", 7, 8],
  "242": ["CG", 9, 9], "249": ["SD", 9, 9], "254": ["KE", 9, 9], "351": ["PT", 9, 9],
  "353": ["IE", 7, 9], "358": ["FI", 6, 11], "370": ["LT", 8, 8], "371": ["LV", 8, 8],
  "372": ["EE", 7, 8], "375": ["BY", 9, 9], "378": ["SM", 6, 10], "380": ["UA", 9, 9],
  "381": ["RS", 8, 10], "385": ["HR", 8, 9], "420": ["CZ", 9, 9], "421": ["SK", 9, 9],
  "852": ["HK", 8, 8], "880": ["BD", 10, 10], "886": ["TW", 9, 9], "888": ["Fragment Anonymous", 8, 11],
  "961": ["LB", 7, 8], "962": ["JO", 8, 9], "963": ["SY", 8, 9], "964": ["IQ", 10, 10],
  "965": ["KW", 8, 8], "966": ["SA", 9, 9], "967": ["YE", 8, 9], "968": ["OM", 8, 8],
  "970": ["PS", 9, 9], "971": ["AE", 9, 9], "972": ["IL", 8, 9], "973": ["BH", 8, 8],
  "974": ["QA", 8, 8], "994": ["AZ", 9, 9], "995": ["GE", 9, 9], "998": ["UZ", 9, 9]
};

function foldUnicodeDigits(raw) {
  let out = "";
  let hasPlus = false;
  for (const ch of String(raw || "").trim()) {
    const cp = ch.codePointAt(0);
    if (ch === "+" && out.length === 0 && !hasPlus) { hasPlus = true; continue; }
    if (cp >= 0x30 && cp <= 0x39) out += ch;
    else if (cp >= 0x0660 && cp <= 0x0669) out += String(cp - 0x0660);
    else if (cp >= 0x06F0 && cp <= 0x06F9) out += String(cp - 0x06F0);
    else if (cp >= 0xFF10 && cp <= 0xFF19) out += String(cp - 0xFF10);
  }
  return { hasPlus, digits: out };
}

function matchItuPrefix(digits) {
  for (const len of [3, 2, 1]) {
    const cc = digits.slice(0, len);
    const plan = ITU_E164_PLANS[cc];
    if (!plan) continue;
    let nsn = digits.slice(len);
    let keepZeroApplied = false;
    if (nsn.startsWith("0")) {
      if (KEEP_LEADING_ZERO_CC.has(cc)) {
        keepZeroApplied = true;
      } else {
        nsn = nsn.slice(1);
      }
    }
    if (nsn.length >= plan[1] && nsn.length <= plan[2]) {
      return { cc, country: plan[0], nsn, keepZeroApplied };
    }
  }
  return null;
}

function validatePhoneE164(rawPhone) {
  const input = String(rawPhone || "");
  const errors = [];
  const warnings = [];
  const { hasPlus, digits } = foldUnicodeDigits(input);

  if (!digits) {
    return { mode: "phone-e164", valid: false, input, errors: ["Phone input contains no digits."], warnings };
  }

  let cc = null;
  let country = null;
  let nsn = null;
  let resolutionPath = "unknown";
  let keepLeadingZeroApplied = false;

  // Stage 1: Explicit international (+, 00, or 011 NANP exit)
  let intlDigits = null;
  if (hasPlus) {
    intlDigits = digits;
    resolutionPath = "explicit_plus";
  } else if (digits.startsWith("00") && digits.length >= 9) {
    intlDigits = digits.slice(2);
    resolutionPath = "explicit_00_prefix";
  } else if (digits.startsWith("011") && digits.length >= 11 && !digits.slice(3).startsWith("1")) {
    intlDigits = digits.slice(3);
    resolutionPath = "explicit_011_nanp_exit";
  }

  if (intlDigits !== null) {
    const m = matchItuPrefix(intlDigits);
    if (m) {
      cc = m.cc;
      country = m.country;
      nsn = m.nsn;
      keepLeadingZeroApplied = m.keepZeroApplied;
    } else if (intlDigits.length >= 7 && intlDigits.length <= 15) {
      cc = intlDigits.slice(0, 3);
      country = "ITU-T (unlisted/generic)";
      nsn = intlDigits.slice(3);
      warnings.push("Country calling code not in built-in shortcut table; verified generic E.164 length (7–15 digits).");
    } else {
      errors.push(`Explicit international number '+${intlDigits}' has invalid E.164 length (${intlDigits.length} digits; valid range 7–15).`);
    }
  } else if (digits.startsWith("0")) {
    // Stage 2: National trunk-0 disambiguation by exact length + carrier prefix
    const d = digits;
    const nationalRules = [
      [11, /^07[3-9]/, "964", "IQ"],
      [11, /^07[12]/, "44", "GB"],
      [11, /^01[0125]/, "20", "EG"],
      [11, /^05/, "90", "TR"],
      [11, /^09/, "98", "IR"],
      [11, /^03/, "92", "PK"],
      [10, /^07[789]/, "962", "JO"],
      [10, /^052/, "971", "AE"],
      [10, /^05[03-9]/, "966", "SA"],
      [10, /^07[013]/, "967", "YE"],
      [10, /^09[3-9]/, "963", "SY"],
      [10, /^09[12]/, "218", "LY"],
      [10, /^06/, "212", "MA"],
      [9, /^0[378]/, "961", "LB"]
    ];
    const hit = nationalRules.find(([len, rx]) => d.length === len && rx.test(d));
    if (hit) {
      cc = hit[2];
      country = hit[3];
      nsn = d.slice(1);
      resolutionPath = "national_trunk_0_disambiguated";
    } else {
      errors.push(`Ambiguous or unrecognized local trunk-'0' phone number '${d}' (${d.length} digits). Provide explicit '+<country_code>'.`);
    }
  } else {
    // Stage 3: Bare local without trunk 0 OR bare international without +
    if (digits.length === 11 && digits.startsWith("89")) {
      cc = "7"; country = "RU/KZ"; nsn = digits.slice(1); resolutionPath = "bare_ru_89_local";
    } else if (digits.length === 10 && /^7[3-9]/.test(digits)) {
      cc = "964"; country = "IQ"; nsn = digits; resolutionPath = "bare_iq_local";
    } else if (digits.length === 10 && /^1[0125]/.test(digits)) {
      cc = "20"; country = "EG"; nsn = digits; resolutionPath = "bare_eg_local";
    } else if (digits.length === 9 && /^5[013-9]/.test(digits)) {
      cc = "966"; country = "SA"; nsn = digits; resolutionPath = "bare_sa_local";
    } else {
      const m = matchItuPrefix(digits);
      if (m) {
        cc = m.cc; country = m.country; nsn = m.nsn; keepLeadingZeroApplied = m.keepZeroApplied;
        resolutionPath = "bare_itu_e164";
      } else {
        errors.push(`Cannot unambiguously infer country calling code for bare digits '${digits}'. Prefix with '+<country_code>'.`);
      }
    }
  }

  const e164 = cc && nsn ? `+${cc}${nsn}` : null;
  if (e164) {
    const totalDigits = cc.length + nsn.length;
    if (totalDigits < 7 || totalDigits > 15) {
      errors.push(`Normalized E.164 '${e164}' has ${totalDigits} digits (ITU-T E.164 requires 7–15).`);
    }
    if (cc === "888") {
      warnings.push("Fragment anonymous number (+888): OTP arrives on fragment.com via SentCodeTypeFragmentSms (not SMS).");
    }
  }

  return {
    mode: "phone-e164",
    valid: errors.length === 0 && Boolean(e164),
    input,
    foldedDigits: digits,
    e164,
    countryCode: cc,
    country,
    nationalNumber: nsn,
    resolutionPath,
    keepLeadingZeroApplied,
    errors,
    warnings
  };
}

function validateDeepLink(rawUrl) {
  const input = String(rawUrl || "").trim();
  const errors = [];
  const warnings = [];
  if (!input) {
    return { mode: "deep-link", valid: false, input, errors: ["Parameter 'url' is required."], warnings };
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return { mode: "deep-link", valid: false, input, errors: [`Malformed URL '${input}'.`], warnings };
  }

  const protocol = parsed.protocol.toLowerCase();
  const host = parsed.hostname.toLowerCase();
  let kind = "unknown";
  let canonicalPath = parsed.pathname;
  let subdomainRewritten = null;

  if (protocol === "tonsite:" || host.endsWith(".ton")) {
    kind = "ton-site";
    const tonHost = host.replace(/-/g, "-h").replace(/\./g, "-d");
    return {
      mode: "deep-link",
      valid: true,
      input,
      kind,
      preservedHash: parsed.hash || null,
      tonProxyLabel: tonHost,
      errors,
      warnings
    };
  }

  if (protocol === "tg:") {
    kind = `tg-${host || parsed.pathname.replace(/^\/+/, "")}`;
    if (parsed.hash) warnings.push("Telegram ignores #fragment on tg:// deep links.");
    if (host === "login") {
      const tok = parsed.searchParams.get("token") || "";
      if (!tok) errors.push("tg://login requires non-empty ?token=<unpadded_base64url>.");
      else if (tok.includes("=") || tok.includes("+") || tok.includes("/")) {
        errors.push("tg://login token MUST use unpadded base64url (no '=', '+', or '/').");
      }
    } else if (host === "privatepost") {
      const ch = parsed.searchParams.get("channel") || "";
      const post = parsed.searchParams.get("post") || "";
      if (ch.startsWith("-100") || ch.startsWith("-")) {
        errors.push(`tg://privatepost channel='${ch}' MUST be a bare positive MTProto ID (strip '-100' prefix!).`);
      } else if (!/^\d+$/.test(ch)) {
        errors.push(`tg://privatepost channel='${ch}' must be a positive numeric ID.`);
      }
      if (!/^\d+$/.test(post)) errors.push(`tg://privatepost post='${post}' must be a positive numeric message ID.`);
    } else if (host === "user") {
      const uid = parsed.searchParams.get("id") || "";
      if (!/^\d+$/.test(uid)) errors.push(`tg://user?id='${uid}' must be a positive numeric user ID.`);
    }
  } else if (protocol === "https:" || protocol === "http:") {
    if (protocol === "http:") warnings.push("Use https:// for production Telegram deep links.");
    if (parsed.hash) warnings.push("Telegram ignores #fragment on t.me deep links.");
    const isApex = host === "t.me" || host === "telegram.me" || host === "telegram.dog";
    const isSubTme = host.endsWith(".t.me");
    if (!isApex && !isSubTme) {
      errors.push(`Unsupported Telegram deep link host '${host}'. Expected t.me, telegram.me, telegram.dog, <username>.t.me, tg://, or tonsite://.`);
    } else {
      if (isSubTme) {
        const sub = host.slice(0, -".t.me".length);
        if (sub.includes(".")) {
          errors.push(`Multi-level subdomain '${host}' is not a valid <username>.t.me rewrite.`);
        } else if (sub.length === 1 || RESERVED_TME_SUBDOMAINS.has(sub)) {
          kind = "reserved-tme-subdomain";
          warnings.push(`'${sub}.t.me' is one of Telegram's 26 reserved subdomains (or single-letter); NOT rewritten to t.me/${sub}.`);
        } else if (!/^[a-z][a-z0-9_]{3,31}$/.test(sub)) {
          errors.push(`Subdomain '${sub}' in '${host}' is not a valid Telegram username.`);
        } else {
          subdomainRewritten = `https://t.me/${sub}${parsed.pathname}${parsed.search}`;
          canonicalPath = `/${sub}${parsed.pathname === "/" ? "" : parsed.pathname}`;
          kind = "subdomain-username-link";
        }
      }

      const segs = canonicalPath.split("/").filter(Boolean);
      if (segs[0] === "c") {
        kind = "private-message-link";
        const ch = segs[1] || "";
        const msgId = segs[2] || "";
        if (ch.startsWith("-100") || ch.startsWith("-")) {
          errors.push(`Private link t.me/c/${ch}/... MUST use bare positive channel ID (remove '-100' -> '${ch.replace(/^-100/, "")}').`);
        } else if (!/^\d+$/.test(ch)) {
          errors.push(`Private link channel segment '${ch}' must be a positive integer.`);
        }
        if (!/^\d+$/.test(msgId)) errors.push(`Private link message segment '${msgId}' must be a positive integer.`);
      } else if (segs[0] === "newbot") {
        kind = "managed-bot-create-link";
        if (segs.length < 2) errors.push("t.me/newbot/<manager_bot>[/<suggested_username>] requires manager bot username.");
      } else if (segs[0] === "botinvite") {
        kind = "bot-owner-bulk-invite";
        if (segs.length < 2) errors.push("t.me/botinvite/<bot_username> requires bot username (invites up to 10 users).");
      } else if (segs[0] && segs[0].startsWith("+")) {
        kind = /^\+\d{7,15}$/.test(segs[0]) ? "phone-link" : "private-invite-link";
      } else if (segs[0] === "addstickers" || segs[0] === "addemoji" || segs[0] === "addlist" || segs[0] === "boost" || segs[0] === "nft" || segs[0] === "giftcode" || segs[0] === "invoice") {
        kind = `special-${segs[0]}`;
        if (!segs[1]) errors.push(`t.me/${segs[0]}/<slug> requires a slug/name segment.`);
      } else if (segs.length >= 1 && kind === "unknown") {
        kind = segs.length === 1 ? "username-or-bot-link" : (/^\d+$/.test(segs[1]) ? "public-post-or-topic-link" : "miniapp-direct-link");
      }
    }
  } else {
    errors.push(`Unsupported URL scheme '${protocol}'. Expected https://t.me/..., tg://..., or tonsite://...`);
  }

  // Validate Bot start / startgroup / startapp payloads across both https://t.me and tg://resolve
  for (const param of ["start", "startgroup", "startapp"]) {
    if (parsed.searchParams.has(param)) {
      const val = parsed.searchParams.get(param) || "";
      if (val.length > 64) {
        errors.push(`Query parameter '${param}' length (${val.length}) exceeds Telegram 64-character limit.`);
      }
      if (val.length > 0 && !/^[A-Za-z0-9_-]+$/.test(val)) {
        errors.push(`Query parameter '${param}=${val}' contains disallowed characters (strictly [A-Za-z0-9_-], use base64url).`);
      }
    }
  }

  const draftText = parsed.searchParams.get("text");
  if (draftText && draftText.startsWith("@")) {
    warnings.push("Draft ?text= starts with '@' — Telegram treats leading '@' as inline mode; prepend a leading space if plain text is intended.");
  }

  return {
    mode: "deep-link",
    valid: errors.length === 0,
    input,
    kind,
    subdomainRewritten,
    params: Object.fromEntries(parsed.searchParams.entries()),
    errors,
    warnings
  };
}

function validateMetaFactoryCapacity(args = {}) {
  const factories = Math.max(1, Number(args.factories) || 50);
  const botsPerFactory = Math.max(1, Number(args.botsPerFactory) || 200);
  const activeRatio = Math.min(1, Math.max(0.01, Number(args.activeRatio) || 0.15));
  const memMb = Math.max(128, Number(args.memAvailableMb) || 4096);
  const nofile = Math.max(1024, Number(args.rlimitNofile) || 65536);
  const miniappMode = String(args.miniappMode || "path").toLowerCase();
  const kibPerHotBot = Math.max(32, Number(args.kibPerHotBot) || 140);
  const kibPerHotFactory = Math.max(24, Number(args.kibPerHotFactory) || 96);
  const kibPerRoute = Math.max(0.2, Number(args.kibPerRegisteredRoute) || 0.8);

  const errors = [];
  const warnings = [];
  if (!["path", "subdomain", "custom-hostname", "dedicated-port"].includes(miniappMode)) {
    errors.push(`Invalid miniappMode '${miniappMode}'. Valid: path, subdomain, custom-hostname, dedicated-port.`);
  }

  const totalSubBots = factories * botsPerFactory;
  const targetHotSubBots = Math.max(16, Math.ceil(totalSubBots * activeRatio));
  const routeTableMb = +((factories * 1.2 + totalSubBots * kibPerRoute) / 1024).toFixed(2);
  const factoryContextsMb = +((factories * kibPerHotFactory) / 1024).toFixed(2);
  const usableRamMb = +(memMb * 0.7).toFixed(1);
  const hotBotRamBudgetMb = Math.max(32, +(usableRamMb - routeTableMb - factoryContextsMb).toFixed(2));
  const maxHotBotsByRam = Math.floor((hotBotRamBudgetMb * 1024) / kibPerHotBot);

  const dedicatedPortFds = miniappMode === "dedicated-port" ? factories * 2 : 2;
  const reservedFds = 512 + 32 + dedicatedPortFds;
  const maxHotBotsByFd = Math.floor(Math.max(0, nofile - reservedFds) / 4);
  const recommendedHotSubBotLru = Math.max(16, Math.min(maxHotBotsByRam, maxHotBotsByFd));
  const bottleneck = maxHotBotsByRam <= maxHotBotsByFd ? "RAM" : "RLIMIT_NOFILE";

  const portCapExceeded = miniappMode === "dedicated-port" && factories > 1500;
  const fitsSingleNode = recommendedHotSubBotLru >= targetHotSubBots && !portCapExceeded && usableRamMb > routeTableMb + factoryContextsMb + 64;
  const recommendedCells = fitsSingleNode
    ? 1
    : Math.max(
        Math.ceil(targetHotSubBots / Math.max(1, recommendedHotSubBotLru)),
        portCapExceeded ? Math.ceil(factories / 1000) : 1
      );

  const sqliteSoftHeapLimitMb = Math.max(16, Math.min(64, Math.floor(memMb / 128)));
  const panelConcurrencyLimit = Math.min(512, Math.max(64, Math.floor(memMb / 16)));
  const perFactoryFairSharePct = factories <= 4 ? 50 : factories <= 20 ? 25 : 15;

  if (miniappMode === "dedicated-port" && factories > 500) {
    warnings.push(`dedicated-port mode with ${factories} factories consumes ${dedicatedPortFds} listener FDs & port slots; prefer wildcard subdomains or Cloudflare for SaaS Custom Hostnames.`);
  }
  if (nofile < 65536) {
    warnings.push(`RLIMIT_NOFILE=${nofile} is low for a Meta-Factory; raise systemd LimitNOFILE=262144.`);
  }
  if (!fitsSingleNode) {
    warnings.push(`Workload exceeds single-node envelope (${targetHotSubBots} target hot sub-bots vs ${recommendedHotSubBotLru} cap on ${bottleneck}); shard factories across ${recommendedCells} pinned cells via consistent hashing on factory_id.`);
  }
  if (miniappMode === "path" && factories > 1) {
    warnings.push("Path-scoped Mini Apps (/app/{factory_id}/) share one browser origin — prefix all localStorage keys by factory_id or use wildcard subdomains for origin isolation.");
  }

  return {
    mode: "meta-factory-capacity",
    valid: errors.length === 0,
    inputs: { factories, botsPerFactory, totalSubBots, activeRatio, memAvailableMb: memMb, rlimitNofile: nofile, miniappMode },
    memoryBreakdownMb: {
      usable70PctMb: usableRamMb,
      routeTablesMb: routeTableMb,
      factoryContextsMb,
      hotSubBotBudgetMb: hotBotRamBudgetMb,
      sqliteSoftHeapLimitMb
    },
    workingSetCaps: {
      targetHotSubBots,
      maxHotBotsByRam,
      maxHotBotsByFd,
      recommendedHotSubBotLru,
      bottleneck,
      reservedFds
    },
    topology: {
      fitsSingleNode,
      recommendedCells,
      shardingKey: "factory_id (pinned single-writer cell per tenant factory)",
      udsInternalWorkers: 16,
      panelConcurrencyLimit,
      perFactoryWebhookFairSharePct: perFactoryFairSharePct,
      bootHydrationQuery: "Keyset pagination (WHERE tenant_id > ?1 ORDER BY tenant_id LIMIT 500)"
    },
    errors,
    warnings
  };
}

function validateSubscriptionIsolation(args = {}) {
  const errors = [];
  const warnings = [];
  const out = { mode: "subscription-isolation", valid: true, errors, warnings };

  // 1. Cross-Factory & Intra-Factory Authority / IDOR Check
  if (args.callerFactoryId !== undefined || args.targetFactoryId !== undefined || args.action !== undefined) {
    const callerFid = String(args.callerFactoryId || "").trim().toLowerCase();
    const targetFid = String(args.targetFactoryId || "").trim().toLowerCase();
    const callerUid = Number(args.callerUserId) || 0;
    const factoryOwnerId = Number(args.factoryOwnerId) || 0;
    const isFactoryAdmin = Boolean(args.isFactoryAdmin);
    const botOwnerId = Number(args.botOwnerId) || 0;
    const isMetaOperator = Boolean(args.isMetaOperator);
    const action = String(args.action || "manage-bot").toLowerCase();

    let allowed = false;
    let httpStatus = 200;
    let authority = "None";
    let reason = "";

    if (callerFid && targetFid && callerFid !== targetFid) {
      allowed = false;
      httpStatus = 404;
      reason = "Cross-factory boundary violation: return silent 404 Entity Not Found (never 403 existence leak).";
      errors.push(reason);
    } else {
      if (callerUid > 0 && callerUid === factoryOwnerId) authority = "FactoryOwner";
      else if (isFactoryAdmin) authority = "FactoryAdmin";
      else if (callerUid > 0 && callerUid === botOwnerId) authority = "SubBotOwner";
      else if (isMetaOperator) {
        authority = "None (Meta-Operator has ZERO implicit tenant sudo!)";
        warnings.push("Non-transitive RBAC: Meta-Platform Operator never receives implicit is_sudo inside child tenant factories/sub-bots; require explicit time-boxed impersonation_grant for support.");
      }

      if (action === "manage-factory" || action === "manage-admins") {
        allowed = authority === "FactoryOwner";
      } else if (action === "manage-paid" || action === "manage-force-sub") {
        allowed = authority === "FactoryOwner" || authority === "FactoryAdmin";
      } else if (action === "manage-bot" || action === "transfer-bot") {
        allowed = authority === "FactoryOwner" || authority === "FactoryAdmin" || authority === "SubBotOwner";
      } else if (action === "view-owned") {
        allowed = callerUid > 0 && (!botOwnerId || callerUid === botOwnerId || authority === "FactoryOwner" || authority === "FactoryAdmin");
      } else {
        errors.push(`Unknown action '${action}'. Valid: manage-factory, manage-admins, manage-paid, manage-force-sub, manage-bot, transfer-bot, view-owned.`);
      }

      if (!allowed && errors.length === 0) {
        httpStatus = 404;
        reason = `Caller (${authority}) is not authorized for '${action}' on target resource inside factory '${targetFid || callerFid}'.`;
        errors.push(reason);
      } else if (allowed) {
        reason = `Authorized as ${authority} strictly within factory '${targetFid || callerFid}'.`;
      }
    }

    out.accessControl = { callerFactoryId: callerFid, targetFactoryId: targetFid, callerUserId: callerUid, authority, action, allowed, httpStatus, reason };
  }

  // 2. 5-State Subscription Lifecycle & Smart Add-On Renewal Retention
  if (args.expiresAt !== undefined || args.renewSeconds !== undefined || args.durableMusicAllowed !== undefined) {
    const now = Number(args.now) || Math.floor(Date.now() / 1000);
    const expiresAt = Number(args.expiresAt) || 0;
    const graceSecs = args.gracePeriodSecs !== undefined ? Math.max(0, Number(args.gracePeriodSecs)) : 3 * 86400;
    const freeBotsEnabled = args.freeBotsEnabled !== undefined ? Boolean(args.freeBotsEnabled) : true;
    const durableMusicAllowed = Boolean(args.durableMusicAllowed);

    const graceEndsAt = expiresAt + graceSecs;
    let state = "FREE";
    let isPaidActive = false;
    if (expiresAt > now) {
      isPaidActive = true;
      state = expiresAt - now <= 86400 ? "ACTIVE_REMINDER_DUE" : "ACTIVE";
    } else if (expiresAt > 0 && graceEndsAt > now) {
      isPaidActive = true;
      state = "GRACE_PERIOD";
    } else if (expiresAt > 0) {
      isPaidActive = false;
      state = freeBotsEnabled ? "EXPIRED_FREE_TIER" : "EXPIRED_STOPPED";
    }

    const effectiveMusicActive = isPaidActive && durableMusicAllowed;
    const lifecycle = {
      now,
      expiresAt,
      graceEndsAt,
      state,
      isPaidActive,
      durableMusicAllowed,
      effectiveMusicActive,
      notificationSenderToken: "parent_factory_bot_token (NEVER Primary Factory token!)",
      notificationRecipients: ["bot.developer_id", "parent_factory.owner_id", "parent_factory_admins_scoped"]
    };

    if (args.renewSeconds !== undefined && Number(args.renewSeconds) > 0) {
      const base = Math.max(expiresAt, now);
      const newExpiresAt = base + Number(args.renewSeconds);
      lifecycle.smartRenewal = {
        stackedFromBase: base,
        newExpiresAt,
        retainedMusicAllowed: durableMusicAllowed,
        resetFlags: { reminder_sent_at: null, grace_notified_at: 0, expired_notified_at: null },
        invariant: durableMusicAllowed
          ? "Previously granted add-on (music_allowed=1) automatically resumes upon renewal."
          : "Previously ungranted add-on (music_allowed=0) remains disabled (NEVER auto-unlocked!)."
      };
    }
    out.lifecycle = lifecycle;
  }

  // 3. Cache-Key & SQL Tenant-Scope Audit
  if (args.cacheKey !== undefined) {
    const ck = String(args.cacheKey);
    const hasRawToken = /\d{8,10}:[A-Za-z0-9_-]{35}/.test(ck);
    const hasTenantScope = /(?:factory|tenant|bot_|token_hash|scope|sha256)/i.test(ck);
    if (hasRawToken) errors.push("Cache key embeds a raw Telegram bot token (OWASP secret leak — use token_scope_hash instead!).");
    if (!hasTenantScope) errors.push(`Cache key '${ck}' lacks tenant/factory/bot scope prefix (high risk of cross-tenant cache poisoning!).`);
    out.cacheKeyAudit = { cacheKey: ck, hasRawToken, hasTenantScope };
  }

  if (args.sql !== undefined) {
    const sql = String(args.sql);
    const touchesScoped = /\b(?:factory_tenants|factory_admins_scoped|factory_paid_subscriptions|factory_subscription_channels_scoped|factory_scoped_settings|factory_bot_custom_rights)\b/i.test(sql);
    const hasFactoryFilter = /\bfactory_id\b/i.test(sql);
    const hasGlobalUniqueChat = /factory_subscription_channels_scoped[\s\S]*unique\s*\(\s*chat_id\s*\)/i.test(sql);
    const hasInstallerOwnershipLeak = /\b(?:or\s+installer_id\s*=|\binstaller_id\s*=\s*\?|\bcreated_by\s*=\s*\?)/i.test(sql) && /\b(?:owner_id|factory_tenants)\b/i.test(sql);
    const bindsMutableUsername = /\bwhere\b[^;]*\b(?:owner_username|developer_username)\s*=/i.test(sql);
    if (touchesScoped && !hasFactoryFilter) {
      errors.push("SQL touches multi-tenant table without 'factory_id' scope constraint (cross-factory data leak — TG-089/TG-099/TG-101).");
    }
    if (hasGlobalUniqueChat) {
      errors.push("Global UNIQUE(chat_id) on factory_subscription_channels_scoped breaks multi-factory isolation; use UNIQUE(factory_id, chat_id) (TG-099).");
    }
    if (hasInstallerOwnershipLeak) {
      errors.push("SQL grants personal bot ownership via 'OR installer_id = ?' (leaks admin-installed customer bots into installer My Bots & causes CWE-863 privilege retention after demotion — TG-131).");
    }
    if (bindsMutableUsername) {
      errors.push("SQL binds bot ownership by mutable @username instead of immutable 64-bit numeric user_id (TG-132).");
    }
    out.sqlAudit = { touchesScoped, hasFactoryFilter, hasGlobalUniqueChat, hasInstallerOwnershipLeak, bindsMutableUsername };
  }

  out.valid = errors.length === 0;
  return out;
}

function validateIdleReclamation(args = {}) {
  const errors = [];
  const warnings = [];
  const now = Number(args.now) || Math.floor(Date.now() / 1000);
  const lastActivityAt = Number(args.lastActivityAt) || 0;
  const warn2DaysSecs = args.warn2DaysSecs !== undefined ? Number(args.warn2DaysSecs) : 8 * 86400;
  const warn1DaySecs = args.warn1DaySecs !== undefined ? Number(args.warn1DaySecs) : 9 * 86400;
  const idleDeleteSecs = args.idleDeleteSecs !== undefined ? Number(args.idleDeleteSecs) : 10 * 86400;
  const currentWarnStage = Number(args.currentWarnStage) || 0;
  const isPaid = Boolean(args.isPaid);
  const paidExpiresAt = Number(args.paidExpiresAt) || 0;
  const gracePeriodSecs = args.gracePeriodSecs !== undefined ? Math.max(0, Number(args.gracePeriodSecs)) : 3 * 86400;
  const factoryId = String(args.factoryId || "acme").trim().toLowerCase();
  const primaryFactoryId = String(args.primaryFactoryId || "primary").trim().toLowerCase();
  const senderTokenScope = String(args.senderTokenScope || "parent-factory").trim().toLowerCase();

  if (warn2DaysSecs >= warn1DaySecs || warn1DaySecs >= idleDeleteSecs) {
    errors.push(`Invalid escalation thresholds: require warn2DaysSecs (${warn2DaysSecs}) < warn1DaySecs (${warn1DaySecs}) < idleDeleteSecs (${idleDeleteSecs}).`);
  }

  if (factoryId !== primaryFactoryId && senderTokenScope === "primary-factory") {
    errors.push(`White-label isolation & 403 violation (TG-109): non-primary factory '${factoryId}' MUST NOT send idle warnings via Primary Factory token; resolve parent factory token for '${factoryId}'.`);
  }

  if (args.activityWriteIntervalSecs !== undefined && Number(args.activityWriteIntervalSecs) < 30) {
    warnings.push(`activityWriteIntervalSecs=${args.activityWriteIntervalSecs}s risks SQLite WAL write amplification (TG-110); throttle RAM activity persistence to >= 60s and flush in batched BEGIN IMMEDIATE transactions.`);
  }

  let deliveryClassification = null;
  if (args.telegramHttpStatus !== undefined) {
    const code = Number(args.telegramHttpStatus);
    if (code === 200) deliveryClassification = { httpStatus: code, kind: "DELIVERED", action: "Stamp idempotency column (reminder_sent_at / grace_notified_at / idle_warn_stage)." };
    else if (code === 403 || code === 400) {
      deliveryClassification = { httpStatus: code, kind: "PERMANENT_UNREACHABLE", action: "Attempt once via same-factory parent token if sub-bot failed, then stamp terminal undeliverable (NEVER infinite 60s retry loop — TG-112)." };
    } else if (code === 429) {
      deliveryClassification = { httpStatus: code, kind: "TRANSIENT_RATE_LIMIT", action: "Honor parameters.retry_after (clamped 1..30s + 200ms jitter), max 3 attempts." };
    } else {
      deliveryClassification = { httpStatus: code, kind: "TRANSIENT_ERROR", action: "Bounded retry (max 3 passes), expire stale outbox notices after 7 days." };
    }
  }

  let stage = "ACTIVE";
  let action = "NOOP";
  let nextStageAt = lastActivityAt > 0 ? lastActivityAt + warn2DaysSecs : now + warn2DaysSecs;
  let antiRaceChecklist = null;

  const withinPaidGrace = isPaid && (paidExpiresAt === 0 || paidExpiresAt + gracePeriodSecs > now);
  if (withinPaidGrace) {
    stage = paidExpiresAt > 0 && paidExpiresAt <= now ? "EXEMPT_GRACE" : "EXEMPT_PAID";
    action = "SKIP_EXEMPT_PAID_BOT";
    nextStageAt = null;
  } else if (lastActivityAt === 0) {
    stage = "UNTRACKED_BACKFILL";
    action = "INITIALIZE_CLOCK_TO_NOW (never delete untracked legacy bots!)";
  } else if (lastActivityAt > now) {
    stage = "CLOCK_SKEW_SKIP";
    action = "SKIP_CLOCK_SKEW";
  } else {
    const idleSecs = now - lastActivityAt;
    if (idleSecs < warn2DaysSecs) {
      stage = "ACTIVE";
      action = "NOOP";
      nextStageAt = lastActivityAt + warn2DaysSecs;
    } else if (idleSecs < warn1DaySecs) {
      stage = currentWarnStage < 8 ? "WARN_48H_DUE" : "WARN_48H_ALREADY_SENT";
      action = currentWarnStage < 8 ? "STAMP_STAGE_8_AND_SEND_48H_WARNING_VIA_PARENT_FACTORY_TOKEN" : "WAIT_FOR_DAY_9";
      nextStageAt = lastActivityAt + warn1DaySecs;
    } else if (idleSecs < idleDeleteSecs) {
      stage = currentWarnStage < 9 ? "WARN_24H_DUE" : "WARN_24H_ALREADY_SENT";
      action = currentWarnStage < 9 ? "STAMP_STAGE_9_AND_SEND_24H_WARNING_VIA_PARENT_FACTORY_TOKEN" : "WAIT_FOR_DAY_10";
      nextStageAt = lastActivityAt + idleDeleteSecs;
    } else {
      stage = "RECLAIM_DELETE_DUE";
      action = "EXECUTE_4_STEP_ANTI_RACE_BARRIER_AND_TEARDOWN";
      nextStageAt = null;
      antiRaceChecklist = [
        "1. Sleep 1s & re-check RAM get_cached_command_activity_at(tenant_id)",
        "2. Open ONLY this candidate's bot.db -> verify BOT_LAST_COMMAND_SETTING -> PRAGMA shrink_memory -> drop",
        "3. Re-query factory_paid_subscriptions (active + 72h grace) to abort if newly upgraded",
        "4. Ordered teardown: status='stopped' -> unregister_bot_token_hash + deleteWebhook(drop_pending_updates=true) -> wait tenant_runtime_is_active==false (15s cap) -> rm -rf -> delete DB row -> clear RAM activity -> notify via parent factory token"
      ];
    }
  }

  return {
    mode: "idle-reclamation",
    valid: errors.length === 0,
    inputs: { factoryId, senderTokenScope, now, lastActivityAt, idleSecs: Math.max(0, now - lastActivityAt), currentWarnStage, isPaid, paidExpiresAt, gracePeriodSecs },
    evaluation: { stage, action, nextStageAt, antiRaceChecklist },
    deliveryClassification,
    errors,
    warnings
  };
}

function validateModerationAndFsm(args = {}) {
  const errors = [];
  const warnings = [];
  const out = { mode: "moderation-and-fsm", valid: true, errors, warnings };
  const now = Number(args.now) || Math.floor(Date.now() / 1000);

  if (args.untilDate !== undefined) {
    const until = Number(args.untilDate);
    const delta = until - now;
    const isPermanent = until === 0 || delta < 30 || delta > 366 * 86400;
    if (until > 0 && delta < 30) {
      errors.push(`until_date delta (${delta}s) is < 30 seconds: Telegram silently treats bans/restrictions < 30s as PERMANENT (TG-122)! Use >= 35..60s.`);
    } else if (delta > 366 * 86400) {
      warnings.push(`until_date delta (${Math.round(delta / 86400)}d) exceeds 366 days: Telegram treats it as PERMANENT.`);
    }
    out.untilDateAudit = { now, untilDate: until, deltaSecs: delta, treatedAsPermanent: isPermanent };
  }

  if (args.unbanOnlyIfBanned === false) {
    errors.push("unbanChatMember with only_if_banned=false KICKS regular active members in supergroups! Always pass only_if_banned: true (TG-123).");
  }
  if (args.independentPermissions === false) {
    errors.push("restrictChatMember with use_independent_chat_permissions=false causes can_send_other_messages/can_add_web_page_previews to implicitly grant media/text rights! Always pass true (TG-124).");
  }

  if (args.deleteMessageIdsCount !== undefined) {
    const count = Math.max(0, Number(args.deleteMessageIdsCount));
    const batches = Math.ceil(count / 100);
    if (count > 100) {
      warnings.push(`deleteMessages supports strictly 1-100 IDs per call (TG-125): chunk ${count} IDs into ${batches} batches of <= 100. Messages > 48h old cannot be deleted (private dice requires > 24h).`);
    }
    out.deleteMessagesPlan = { count, maxPerCall: 100, requiredBatches: batches, maxAgeHours: 48 };
  }

  if (args.messageText !== undefined) {
    const len = [...String(args.messageText)].length;
    if (len > 4096) {
      errors.push(`Message text length (${len} chars) exceeds Telegram's 4,096-character limit; split HTML-safely closing/reopening open tags (TG-129).`);
    }
    out.messageBudget = { chars: len, limit: 4096, recommendedChunks: Math.max(1, Math.ceil(len / 3900)) };
  }

  if (args.captionText !== undefined) {
    const len = [...String(args.captionText)].length;
    if (len > 1024) {
      errors.push(`Media caption length (${len} chars) exceeds Telegram's 1,024-character limit.`);
    }
    out.captionBudget = { chars: len, limit: 1024 };
  }

  if (Array.isArray(args.allowedUpdates)) {
    const set = new Set(args.allowedUpdates.map((x) => String(x)));
    if (args.needsChatMember && !set.has("chat_member")) {
      errors.push("allowed_updates omits 'chat_member' (excluded by default on empty list — required for join/ban/anti-admin-abuse tracking, TG-126).");
    }
    if (args.needsReactions && !set.has("message_reaction")) {
      errors.push("allowed_updates omits 'message_reaction' (excluded by default — required for reaction tracking/locks, TG-126).");
    }
    out.allowedUpdatesAudit = { count: set.size, hasChatMember: set.has("chat_member"), hasMessageReaction: set.has("message_reaction") };
  }

  if (args.fsmKey !== undefined) {
    const k = String(args.fsmKey);
    const hasChat = /(?:chat|group)/i.test(k);
    const hasUser = /(?:user|uid|sender)/i.test(k);
    const hasTenant = /(?:factory|bot|tenant)/i.test(k);
    if (!hasChat || !hasUser || !hasTenant) {
      errors.push(`FSM key '${k}' misses multi-tenant/chat isolation dimensions (TG-121); require composite (factory_id, bot_id, bare_chat_id, user_id).`);
    }
    out.fsmKeyAudit = { fsmKey: k, hasTenant, hasChat, hasUser };
  }

  if (args.paidMediaStarCount !== undefined || args.paidMediaCount !== undefined) {
    const stars = args.paidMediaStarCount !== undefined ? Number(args.paidMediaStarCount) : 1;
    const media = args.paidMediaCount !== undefined ? Number(args.paidMediaCount) : 1;
    if (stars < 1 || stars > 25000) errors.push(`sendPaidMedia star_count=${stars} is outside official 1..25000 XTR range.`);
    if (media < 1 || media > 10) errors.push(`sendPaidMedia media count=${media} is outside official 1..10 items range.`);
    out.paidMediaAudit = { starCount: stars, maxStars: 25000, mediaCount: media, maxMedia: 10, custodyNote: "Channel chat_id credits channel balance; otherwise credits bot balance." };
  }

  if (args.subscriptionPeriod !== undefined || args.subscriptionStars !== undefined) {
    const period = args.subscriptionPeriod !== undefined ? Number(args.subscriptionPeriod) : 2592000;
    const stars = args.subscriptionStars !== undefined ? Number(args.subscriptionStars) : 100;
    if (period !== 2592000) errors.push(`createInvoiceLink subscription_period=${period} MUST strictly equal 2592000 seconds (30 days) for Telegram Stars subscriptions (TG-134).`);
    if (stars < 1 || stars > 10000) errors.push(`Stars recurring subscription amount=${stars} exceeds official 1..10000 XTR cap (TG-134).`);
    out.starSubscriptionAudit = { subscriptionPeriod: period, requiredPeriodSecs: 2592000, stars, maxStars: 10000 };
  }

  if (args.requestUsersMaxQuantity !== undefined) {
    const qty = Number(args.requestUsersMaxQuantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
      errors.push(`KeyboardButtonRequestUsers max_quantity=${qty} is outside official 1..10 range (TG-135).`);
    }
    out.requestUsersAudit = { maxQuantity: qty, min: 1, max: 10 };
  }

  if (args.startToken !== undefined) {
    const tok = String(args.startToken);
    const validLen = tok.length >= 1 && tok.length <= 64;
    const validCharset = /^[A-Za-z0-9_-]+$/.test(tok);
    if (!validLen) errors.push(`Deep-link /start parameter length (${tok.length}) must be 1..64 characters (TG-133).`);
    if (!validCharset) errors.push(`Deep-link /start parameter '${tok}' contains forbidden characters (allowed: A-Z, a-z, 0-9, _, -; TG-133).`);
    out.startTokenAudit = { length: tok.length, maxLength: 64, validCharset };
  }

  out.valid = errors.length === 0;
  return out;
}

export function validateTelegramPayload(args = {}) {
  const mode = String(args.mode || "").toLowerCase();
  if (mode === "rich-html") return validateRichHtml(args.html, Boolean(args.isDraft));
  if (mode === "rich-ast") return validateRichAst(args.ast);
  if (mode === "widget-html") return validateWidgetHtml(args.html);
  if (mode === "phone-e164") return validatePhoneE164(args.phone);
  if (mode === "deep-link") return validateDeepLink(args.url);
  if (mode === "meta-factory-capacity") return validateMetaFactoryCapacity(args);
  if (mode === "subscription-isolation") return validateSubscriptionIsolation(args);
  if (mode === "idle-reclamation") return validateIdleReclamation(args);
  if (mode === "moderation-and-fsm") return validateModerationAndFsm(args);

  if (mode === "callback-data") {
    const data = String(args.data ?? "");
    const utf8Bytes = Buffer.byteLength(data, "utf8");
    const valid = utf8Bytes >= 1 && utf8Bytes <= 64;
    return {
      mode,
      valid,
      utf8Bytes,
      maxBytes: 64,
      remainingBytes: 64 - utf8Bytes,
      base64Encoded: Buffer.from(data, "utf8").toString("base64"),
      errors: valid ? [] : [`callback_data length is ${utf8Bytes} UTF-8 bytes (Telegram requires 1–64 bytes).`]
    };
  }

  if (mode === "utf16-offsets") {
    const text = String(args.text || "");
    const needle = String(args.needle || "");
    const totalUtf16Units = text.length; // JS string length IS UTF-16 code units!
    const totalCodePoints = [...text].length;
    const totalUtf8Bytes = Buffer.byteLength(text, "utf8");
    const matches = [];
    if (needle) {
      let pos = 0;
      while ((pos = text.indexOf(needle, pos)) !== -1) {
        matches.push({ offset: pos, length: needle.length, substring: needle });
        pos += Math.max(1, needle.length);
      }
    }
    return {
      mode,
      note: "Telegram MessageEntity offset & length are strictly UTF-16 code units (emojis / astral plane = 2 units each).",
      totalUtf16Units,
      totalCodePoints,
      totalUtf8Bytes,
      surrogatePairsCount: totalUtf16Units - totalCodePoints,
      matches
    };
  }

  if (mode === "chat-id") {
    const out = { mode };
    if (args.chatId !== undefined) {
      const n = BigInt(String(args.chatId).trim());
      let bare = n;
      let kind = "private_user_or_bare";
      if (n <= -1000000000000n) {
        bare = -1000000000000n - n;
        kind = "supergroup_or_channel";
      } else if (n < 0n) {
        bare = -n;
        kind = "legacy_basic_group";
      }
      out.chat = {
        input: n.toString(),
        kind,
        barePositiveId: bare.toString(),
        botApiSupergroupId: (-1000000000000n - bare).toString()
      };
    }
    if (args.queryId !== undefined) {
      const q = BigInt(String(args.queryId).trim());
      const asU64 = BigInt.asUintN(64, q);
      const asI64 = BigInt.asIntN(64, q);
      out.callbackQueryId = {
        input: q.toString(),
        botApiUnsignedU64: asU64.toString(),
        mtprotoSignedI64: asI64.toString()
      };
    }
    if (!out.chat && !out.callbackQueryId) {
      return { error: "Provide 'chatId' and/or 'queryId' for mode='chat-id'." };
    }
    return out;
  }

  if (mode === "stars-math") {
    const msgs = Math.max(1, Number(args.messages) || 10000);
    const paidRate = Math.min(1000, Math.max(31, Number(args.paidRatePerSec) || 1000));
    const rttMs = Math.max(10, Number(args.avgRttMs) || 120);
    const freeSeconds = Math.ceil(msgs / 30);
    const paidSeconds = Math.ceil(msgs / paidRate);
    // Telegram charges 0.1 XTR per message sent with allow_paid_broadcast above free tier
    const estStarsCost = +(msgs * 0.1).toFixed(1);
    const concurrencyNeeded = Math.ceil((paidRate * rttMs) / 1000);
    return {
      mode,
      messages: msgs,
      freeBroadcast: { ratePerSec: 30, etaSeconds: freeSeconds, starsCostXtr: 0 },
      paidBroadcast: {
        ratePerSec: paidRate,
        etaSeconds: paidSeconds,
        feePerMessageXtr: 0.1,
        estimatedTotalXtr: estStarsCost,
        littlesLawConcurrency: concurrencyNeeded,
        avgRttMs: rttMs,
        safetyRule: "ALWAYS enforce a hard per-campaign Stars spend circuit-breaker before enabling allow_paid_broadcast!"
      }
    };
  }

  if (mode === "factory-budget") {
    const memMb = Math.max(64, Number(args.memAvailableMb) || 2048);
    const nofile = Math.max(1024, Number(args.rlimitNofile) || 65536);
    const kibPerTenant = Math.max(32, Number(args.kibPerActiveTenant) || 140);
    const fdsPerTenant = Math.max(2, Number(args.fdsPerTenant) || 4);
    const ramCap = Math.floor(((memMb * 1024) * 0.75) / kibPerTenant);
    const fdCap = Math.floor(Math.max(0, nofile - 512) / fdsPerTenant);
    const hotBudget = Math.max(16, Math.min(ramCap, fdCap));
    const softHeapMb = Math.max(16, Math.min(32, Math.floor(memMb / 256)));
    return {
      mode,
      inputs: { memAvailableMb: memMb, rlimitNofile: nofile, kibPerActiveTenant: kibPerTenant, fdsPerTenant },
      ramCapActiveTenants: ramCap,
      fdCapActiveTenants: fdCap,
      recommendedHotWorkingSet: hotBudget,
      bottleneck: ramCap <= fdCap ? "RAM" : "RLIMIT_NOFILE",
      sqliteSoftHeapLimitBytes: softHeapMb * 1024 * 1024,
      sqliteSoftHeapLimitMb: softHeapMb,
      note: "Distinguish 100K+ registered tenants on disk from this bounded lease-pinned LRU active working set!"
    };
  }

  if (mode === "mtproto-range") {
    const totalSize = Math.max(0, Number(args.totalSize) || 0);
    const precise = Boolean(args.precise);
    const chunkSize = Number(args.chunkSize) || 524288;
    const errors = [];
    const warnings = [];
    const align = precise ? 1024 : 4096;

    if (chunkSize <= 0 || chunkSize % align !== 0) {
      errors.push(`MTProto upload.getFile limit=${chunkSize} must be divisible by ${align} B (${precise ? "precise=true" : "precise=false"}).`);
    }
    if (!precise && 1048576 % chunkSize !== 0) {
      errors.push(`With precise=false, 1,048,576 (1 MiB) must be evenly divisible by limit=${chunkSize} (recommended: 524288 = 512 KiB).`);
    }
    if (precise && chunkSize > 1048576) {
      errors.push(`With precise=true, limit=${chunkSize} must not exceed 1,048,576 (1 MiB).`);
    }

    let rangeStart = 0;
    let rangeEnd = totalSize;
    let httpStatus = 200;
    let contentRange = null;

    if (args.rangeHeader) {
      const raw = String(args.rangeHeader).trim();
      const spec = raw.startsWith("bytes=") ? raw.slice(6).trim() : null;
      if (!spec || spec.includes(",")) {
        errors.push(`Unsupported or multi-part HTTP Range header '${raw}' (use single 'bytes=start-end').`);
      } else if (totalSize === 0) {
        httpStatus = 416;
        contentRange = "bytes */0";
        errors.push("Range unsatisfiable on 0-byte file (HTTP 416).");
      } else {
        const [sRaw, eRaw] = spec.split("-");
        if (sRaw === "") {
          const suffix = Number(eRaw);
          if (!Number.isInteger(suffix) || suffix <= 0) {
            httpStatus = 416;
            contentRange = `bytes */${totalSize}`;
            errors.push("Invalid suffix byte range (HTTP 416).");
          } else {
            rangeStart = Math.max(0, totalSize - suffix);
            rangeEnd = totalSize;
            httpStatus = 206;
          }
        } else {
          const s = Number(sRaw);
          const e = eRaw === "" ? totalSize - 1 : Number(eRaw);
          if (!Number.isInteger(s) || !Number.isInteger(e) || s < 0 || s >= totalSize || e < s) {
            httpStatus = 416;
            contentRange = `bytes */${totalSize}`;
            errors.push(`Unsatisfiable byte range '${raw}' for totalSize=${totalSize} (HTTP 416).`);
          } else {
            rangeStart = s;
            rangeEnd = Math.min(totalSize, e + 1);
            httpStatus = 206;
          }
        }
        if (httpStatus === 206) {
          contentRange = `bytes ${rangeStart}-${rangeEnd - 1}/${totalSize}`;
        }
      }
    }

    let offset = args.offset !== undefined ? Number(args.offset) : Math.floor(rangeStart / chunkSize) * chunkSize;
    if (offset < 0 || offset % align !== 0) {
      errors.push(`MTProto upload.getFile offset=${offset} must be non-negative and divisible by ${align} B.`);
    }
    if (errors.length === 0 && Math.floor(offset / 1048576) !== Math.floor((offset + chunkSize - 1) / 1048576)) {
      errors.push(`1 MiB boundary violation: offset=${offset} + limit=${chunkSize} crosses a 1,048,576-byte boundary (returns 400 OFFSET_INVALID/LIMIT_INVALID).`);
    }

    const firstAlignedOffset = chunkSize > 0 ? Math.floor(rangeStart / chunkSize) * chunkSize : 0;
    const chunkCount = totalSize > 0 && chunkSize > 0 ? Math.ceil(Math.max(0, rangeEnd - firstAlignedOffset) / chunkSize) : 0;
    if (chunkSize !== 524288) {
      warnings.push("524,288 B (512 KiB) is the recommended MTProto chunk size for zero-disk pipelined streaming.");
    }

    return {
      mode,
      valid: errors.length === 0,
      httpStatus,
      contentLength: Math.max(0, rangeEnd - rangeStart),
      contentRange,
      mtprotoPlan: {
        precise,
        alignmentBytes: align,
        chunkSizeBytes: chunkSize,
        firstAlignedOffset,
        initialSliceSkipBytes: Math.max(0, rangeStart - firstAlignedOffset),
        chunksToFetch: chunkCount,
        singleChunkBoundaryCheck: `${Math.floor(offset / 1048576)} == ${Math.floor((offset + chunkSize - 1) / 1048576)}`
      },
      errors,
      warnings
    };
  }

  if (mode === "tgcloud-config") {
    const errors = [];
    const warnings = [];
    const code = String(args.code || "");
    const kvKey = args.kvKey !== undefined ? String(args.kvKey) : null;
    const kvValue = args.kvValue;
    const kvTtl = args.kvTtl !== undefined ? Number(args.kvTtl) : null;
    const taskDelay = args.taskDelay !== undefined ? Number(args.taskDelay) : null;
    const taskAt = args.taskAt !== undefined ? Number(args.taskAt) : null;

    if (kvKey !== null) {
      if (kvKey.length < 1 || kvKey.length > 128) {
        errors.push(`tgcloud cache/kv key length (${kvKey.length}) must be 1–128 characters -> LIMIT_EXCEEDED.`);
      }
      if (!/^[A-Za-z0-9_.\-:/]+$/.test(kvKey)) {
        errors.push(`tgcloud cache/kv key '${kvKey}' contains forbidden characters (allowed: A-Z a-z 0-9 _ - . : /) -> INVALID_REQUEST.`);
      }
    }
    if (kvValue !== undefined) {
      if (kvValue === null) {
        errors.push("tgcloud cache/kv cannot store null (get returns null exclusively on cache miss).");
      } else {
        const bytes = Buffer.byteLength(JSON.stringify(kvValue), "utf8");
        if (bytes > 65536) errors.push(`tgcloud cache/kv JSON value (${bytes} B) exceeds 64 KB (65,536 B) cap -> LIMIT_EXCEEDED.`);
      }
    }
    if (kvTtl !== null && (!Number.isInteger(kvTtl) || kvTtl < 1 || kvTtl > 2592000)) {
      errors.push(`tgcloud ttl=${kvTtl} must be an integer between 1 and 2,592,000 seconds (30 days) -> LIMIT_EXCEEDED.`);
    }
    if (taskDelay !== null && (taskDelay < 0 || taskDelay > 86400)) {
      errors.push(`tgcloud tasks.enqueue delay=${taskDelay}s exceeds maximum 24-hour (86,400s) lookahead.`);
    }
    if (taskAt !== null && taskAt > 4102444800) {
      errors.push(`tgcloud tasks.enqueue at=${taskAt} looks like milliseconds (Date.now()); official API requires Unix SECONDS!`);
    }
    if (code) {
      if (/\.(?:references)\s*\(|\bforeignKey\s*\(/.test(code)) {
        errors.push("Telegram Serverless disables PRAGMA foreign_keys: .references() / foreignKey() throw and block deploy!");
      }
      if (/\b(?:setTimeout|setInterval)\s*\(/.test(code)) {
        errors.push("Telegram Serverless V8 sandbox has NO timers (setTimeout/setInterval): use tasks.enqueue() or cron schedules.");
      }
      if (/\bBuffer\.(?:from|alloc|concat)\b/.test(code)) {
        errors.push("Telegram Serverless has NO Node Buffer: use standard Uint8Array.");
      }
      if (/X-Frame-Options/i.test(code)) {
        warnings.push("Do not set X-Frame-Options in tgcloud.jsonc static headers — Telegram Web opens Mini Apps inside an iframe.");
      }
      if (/from\s+["']\.\.?\/[^"']+["']/.test(code)) {
        for (const m of code.matchAll(/from\s+["'](\.\.?\/[^"']+)["']/g)) {
          if (!m[1].endsWith(".js")) errors.push(`Relative tgcloud import '${m[1]}' MUST include explicit '.js' extension.`);
        }
      }
      if (/tasks\.enqueue\s*\([^)]*Date\.now\s*\(\s*\)/.test(code)) {
        errors.push("tasks.enqueue({ at: Date.now() ... }) passes milliseconds instead of Unix seconds (use Math.floor(Date.now()/1000) or message.date).");
      }
    }
    return { mode, valid: errors.length === 0, errors, warnings };
  }

  return { error: `Unknown validation mode '${mode}'. Valid: rich-html, rich-ast, widget-html, callback-data, utf16-offsets, chat-id, stars-math, factory-budget, mtproto-range, tgcloud-config, phone-e164, deep-link, meta-factory-capacity, subscription-isolation, idle-reclamation, moderation-and-fsm.` };
}
