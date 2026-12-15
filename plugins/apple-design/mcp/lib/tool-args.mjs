export const GLOBAL_ALIASES = {
  query: ["userQuery", "question", "q", "search"]
};

export const RESOLVE_ALIASES = {
  ...GLOBAL_ALIASES,
  topic: ["libraryName", "subsystem", "name", "subject"]
};

export const QUERY_DOCS_ALIASES = {
  ...GLOBAL_ALIASES,
  topicId: ["id", "libraryId", "libraryID", "libraryName", "subsystem"],
  language: ["target", "platform", "lang"]
};

export const GREP_ALIASES = {
  pattern: ["regex", "symbol"],
  "-i": ["ignore_case", "ignoreCase", "case_insensitive"],
  "-F": ["fixed_strings", "fixedStrings", "literal"],
  "-C": ["context", "context_lines"],
  "-A": ["after_context", "afterContext"],
  "-B": ["before_context", "beforeContext"],
  "-w": ["word_regexp", "wordRegexp"],
  output_mode: ["outputMode"],
  head_limit: ["limit", "max_results", "maxResults"]
};

export const READ_ALIASES = {
  file_path: ["path", "file", "filePath"],
  offset: ["lineStart", "startLine", "start_line"],
  limit: ["lineCount", "lines", "maxLines"]
};

export const TYPE_GLOBS = {
  glsl: ["*.glsl", "*.vert", "*.frag", "*Glsl.ts"],
  msl: ["*.metal"],
  ts: ["*.ts", "*.tsx"],
  swift: ["*.swift"],
  ll: ["*.ll"],
  air: ["*.ll"],
  json: ["*.json"],
  txt: ["*.txt"],
  asm: ["*.txt", "*.asm"],
  mm: ["*.mm", "*.h", "*.cpp"],
  md: ["*.md"],
  svg: ["*.svg"]
};

export function aliasArgs(raw, aliasMap) {
  if (!raw || typeof raw !== "object") return {};
  const out = { ...raw };
  for (const [canonical, alts] of Object.entries(aliasMap || {})) {
    if (canonical in out && out[canonical] !== undefined) continue;
    for (const alt of alts) {
      if (alt in out && out[alt] !== undefined) {
        out[canonical] = out[alt];
        delete out[alt];
        break;
      }
    }
  }
  return out;
}

export function normalizeGrepArgs(raw) {
  const args = aliasArgs(raw, GREP_ALIASES);
  if (!("pattern" in args) && typeof args.query === "string") {
    const q = args.query.trim();
    delete args.query;
    if (!/\s/.test(q) || args["-F"] === true) {
      args.pattern = q;
    } else {
      return {
        error:
          'grep_apple_source expects "pattern" (a regex or exact identifier, e.g. "snellBevelDisp" or "DarkSpecular_1|DarkSpecular_2"; pass -F:true for spaces). For natural-language questions, call query_apple_docs instead.'
      };
    }
  }
  return { args };
}

export function globToRegExp(glob) {
  const escaped = String(glob || "*")
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, "__DBLSTAR__")
    .replace(/\*/g, "[^/]*")
    .replace(/\?/g, "[^/]")
    .replace(/__DBLSTAR__/g, ".*");
  return new RegExp(`^${escaped}$`, "i");
}
