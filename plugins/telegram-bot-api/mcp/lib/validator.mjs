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

export function validateTelegramPayload(args = {}) {
  const mode = String(args.mode || "").toLowerCase();
  if (mode === "rich-html") return validateRichHtml(args.html, Boolean(args.isDraft));
  if (mode === "rich-ast") return validateRichAst(args.ast);
  if (mode === "widget-html") return validateWidgetHtml(args.html);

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

  return { error: `Unknown validation mode '${mode}'. Valid: rich-html, rich-ast, widget-html, callback-data, utf16-offsets, chat-id, stars-math, factory-budget, mtproto-range, tgcloud-config.` };
}
