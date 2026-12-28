#!/usr/bin/env bash
set -euo pipefail

MODE="${1:-update}"
if [ "$#" -gt 0 ]; then shift; fi

EXA_KEY=""
CONTEXT7_KEY=""
CLEAR_KEYS=0
FORCE=0
WITH_FRIDA=0
OFFLINE=0
PLAIN=0
REEXEC=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --exa-key) EXA_KEY="${2:-}"; shift 2 ;;
    --context7-key) CONTEXT7_KEY="${2:-}"; shift 2 ;;
    --clear-keys) CLEAR_KEYS=1; shift ;;
    --force) FORCE=1; shift ;;
    --with-frida) WITH_FRIDA=1; shift ;;
    --offline) OFFLINE=1; shift ;;
    --plain) PLAIN=1; shift ;;
    --reexec) REEXEC=1; shift ;;
    *) shift ;;
  esac
done

SELF_SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"
BUNDLE_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PLUGINS_SRC="$BUNDLE_ROOT/plugins"
REPO_KEYS_FILE="$BUNDLE_ROOT/keys/keys.json"

GEMINI_CONFIG="$HOME/.gemini/config"
PLUGINS_DEST="$GEMINI_CONFIG/plugins"
SKILLS_DEST="$GEMINI_CONFIG/skills"
RUNTIMES_ROOT="$GEMINI_CONFIG/runtimes"
VAULT_KEYS_FILE="$GEMINI_CONFIG/antigravity-plugins.keys.json"
LOCK_DIR="$GEMINI_CONFIG/.antigravity-plugins.lockdir"
OAUTH_FILE="$HOME/.gemini/antigravity/mcp_oauth_tokens.json"

mkdir -p "$PLUGINS_DEST" "$SKILLS_DEST" "$RUNTIMES_ROOT"

IS_TTY=0
if [ "$PLAIN" -eq 0 ] && [ -t 1 ] && [ -z "${CI:-}" ] && [ -z "${GITHUB_ACTIONS:-}" ] && [ "${TERM:-}" != "dumb" ]; then
  IS_TTY=1
fi
USE_COLOR=0
if [ "$IS_TTY" -eq 1 ] && [ -z "${NO_COLOR:-}" ]; then
  USE_COLOR=1
fi

C_RESET=""
C_CYAN=""
C_GREEN=""
C_YELLOW=""
C_RED=""
C_DIM=""
if [ "$USE_COLOR" -eq 1 ]; then
  C_RESET=$'\033[0m'
  C_CYAN=$'\033[36m'
  C_GREEN=$'\033[32m'
  C_YELLOW=$'\033[33m'
  C_RED=$'\033[31m'
  C_DIM=$'\033[90m'
fi

BAR_WIDTH=24
TOTAL_STEPS=7
if [ "$MODE" = "update" ]; then TOTAL_STEPS=8; fi
COMPLETED_STEPS=0
LAST_LINE_LEN=0
SUITE_START_MS="$(node -e 'process.stdout.write(String(Date.now()))')"
WARNINGS=()
TEMP_LOGS=()

cleanup_all() {
  if [ "$IS_TTY" -eq 1 ]; then
    if [ "$LAST_LINE_LEN" -gt 0 ]; then
      printf '\r%*s\r' "$LAST_LINE_LEN" ""
    fi
    printf '\033[?25h'
  fi
  if [ "${#TEMP_LOGS[@]}" -gt 0 ]; then
    for tf in "${TEMP_LOGS[@]}"; do
      [ -n "$tf" ] && rm -f "$tf" 2>/dev/null || true
    done
  fi
  rmdir "$LOCK_DIR" 2>/dev/null || true
}
trap cleanup_all EXIT

if ! mkdir "$LOCK_DIR" 2>/dev/null; then
  printf '[FAIL] Another Antigravity plugin install/update is already running (lock: %s)\n' "$LOCK_DIR" >&2
  exit 1
fi

if [ "$IS_TTY" -eq 1 ]; then
  printf '\033[?25l'
fi

get_cols() {
  local cols=""
  cols="$(tput cols 2>/dev/null || echo "${COLUMNS:-100}")"
  if ! [[ "$cols" =~ ^[0-9]+$ ]] || [ "$cols" -lt 40 ]; then cols=100; fi
  printf '%s' "$cols"
}

format_bar() {
  local done="$1"
  local total="$2"
  local filled=0
  if [ "$total" -gt 0 ]; then
    filled=$(( (done * BAR_WIDTH + total / 2) / total ))
  fi
  if [ "$filled" -gt "$BAR_WIDTH" ]; then filled="$BAR_WIDTH"; fi
  local empty=$(( BAR_WIDTH - filled ))
  local fstr="" estr=""
  if [ "$filled" -gt 0 ]; then fstr="$(printf '%*s' "$filled" '' | tr ' ' '#')"; fi
  if [ "$empty" -gt 0 ]; then estr="$(printf '%*s' "$empty" '' | tr ' ' '-')"; fi
  printf '[%s%s]' "$fstr" "$estr"
}

render_live_bar() {
  [ "$IS_TTY" -eq 1 ] || return 0
  local frame="$1"
  local label="$2"
  local elapsed_sec="$3"
  local pct=$(( (COMPLETED_STEPS * 100) / TOTAL_STEPS ))
  local bar
  bar="$(format_bar "$COMPLETED_STEPS" "$TOTAL_STEPS")"
  local step_no=$(( COMPLETED_STEPS + 1 ))
  if [ "$step_no" -gt "$TOTAL_STEPS" ]; then step_no="$TOTAL_STEPS"; fi
  local mins=$(( elapsed_sec / 60 ))
  local secs=$(( elapsed_sec % 60 ))
  local clock
  clock="$(printf '%02d:%02d' "$mins" "$secs")"
  local prefix
  prefix="$(printf '  [%s] %s %3d%% (%d/%d) %s  ' "$frame" "$bar" "$pct" "$step_no" "$TOTAL_STEPS" "$clock")"
  local max_w=$(( $(get_cols) - 1 ))
  local avail=$(( max_w - ${#prefix} ))
  if [ "$avail" -lt 8 ]; then avail=8; fi
  local clipped="$label"
  if [ "${#clipped}" -gt "$avail" ]; then
    clipped="${clipped:0:$((avail - 3))}..."
  fi
  local full="${prefix}${clipped}"
  local pad_len=0
  if [ "${#full}" -lt "$LAST_LINE_LEN" ]; then pad_len=$(( LAST_LINE_LEN - ${#full} )); fi
  local pad=""
  if [ "$pad_len" -gt 0 ]; then pad="$(printf '%*s' "$pad_len" '')"; fi
  printf '\r  %s[%s]%s %s%s%s %3d%% (%d/%d) %s  %s%s' "$C_CYAN" "$frame" "$C_RESET" "$C_CYAN" "$bar" "$C_RESET" "$pct" "$step_no" "$TOTAL_STEPS" "$clock" "$clipped" "$pad"
  LAST_LINE_LEN="${#full}"
}

write_step_result() {
  local status="$1"
  local message="$2"
  local sec_str="$3"
  if [ "$IS_TTY" -eq 1 ] && [ "$LAST_LINE_LEN" -gt 0 ]; then
    printf '\r%*s\r' "$LAST_LINE_LEN" ""
    LAST_LINE_LEN=0
  fi
  if [ "$status" != "FAIL" ]; then
    COMPLETED_STEPS=$(( COMPLETED_STEPS + 1 ))
    if [ "$COMPLETED_STEPS" -gt "$TOTAL_STEPS" ]; then COMPLETED_STEPS="$TOTAL_STEPS"; fi
  fi
  local pct=$(( (COMPLETED_STEPS * 100 + TOTAL_STEPS / 2) / TOTAL_STEPS ))
  local bar
  bar="$(format_bar "$COMPLETED_STEPS" "$TOTAL_STEPS")"
  local tag="[ OK ]" color="$C_GREEN"
  case "$status" in
    WARN) tag="[WARN]"; color="$C_YELLOW" ;;
    FAIL) tag="[FAIL]"; color="$C_RED" ;;
    SKIP) tag="[SKIP]"; color="$C_DIM" ;;
  esac
  printf '%s%s%s %s%s%s %3d%% %5ss  %s\n' "$color" "$tag" "$C_RESET" "$color" "$bar" "$C_RESET" "$pct" "$sec_str" "$message"
}

now_ms() {
  node -e 'process.stdout.write(String(Date.now()))'
}

elapsed_dec() {
  local start_ms="$1"
  local end_ms
  end_ms="$(now_ms)"
  node -e "process.stdout.write(((Number(process.argv[2])-Number(process.argv[1]))/1000).toFixed(1))" "$start_ms" "$end_ms"
}

run_async() {
  local label="$1"
  shift
  local log_file
  log_file="$(mktemp)"
  TEMP_LOGS+=("$log_file")
  local start_s
  start_s="$(date +%s)"
  "$@" >"$log_file" 2>&1 &
  local pid=$!
  local frames=('|' '/' '-' '\')
  local tick=0
  while kill -0 "$pid" 2>/dev/null; do
    if [ "$IS_TTY" -eq 1 ]; then
      local cur_s
      cur_s="$(date +%s)"
      render_live_bar "${frames[$((tick % 4))]}" "$label" "$((cur_s - start_s))"
    fi
    sleep 0.1
    tick=$((tick + 1))
  done
  local rc=0
  wait "$pid" || rc=$?
  LAST_ASYNC_LOG="$log_file"
  return "$rc"
}

file_sha256() {
  node -e 'const fs=require("fs"),c=require("crypto"); process.stdout.write(fs.existsSync(process.argv[1])?c.createHash("sha256").update(fs.readFileSync(process.argv[1])).digest("hex"):"");' "$1"
}

write_banner() {
  local title="ANTIGRAVITY PLUGINS SUITE :: INSTALL"
  if [ "$MODE" = "update" ]; then title="ANTIGRAVITY PLUGINS SUITE :: UPDATE"; fi
  local plugin_count
  plugin_count="$(find "$PLUGINS_SRC" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | wc -l | tr -d ' ')"
  local sub="${plugin_count} Plugins | Remote HTTP + Offline Vaults | Versioned Runtimes"
  local border="+--------------------------------------------------------------------+"
  printf '%s%s%s\n' "$C_CYAN" "$border" "$C_RESET"
  printf '|  %-64s  |\n' "$title"
  printf '|  %-64s  |\n' "$sub"
  printf '%s%s%s\n' "$C_CYAN" "$border" "$C_RESET"
}

write_banner

NODE_BIN="$(command -v node)"
NPM_BIN="$(command -v npm)"

if [ "$MODE" = "update" ]; then
  STEP_T0="$(now_ms)"
  if [ "$OFFLINE" -eq 1 ] || [ ! -d "$BUNDLE_ROOT/.git" ] || ! command -v git >/dev/null 2>&1; then
    write_step_result "SKIP" "Sync repository (offline or non-git bundle)" "$(elapsed_dec "$STEP_T0")"
  else
    PRE_HASH="$(file_sha256 "$SELF_SCRIPT")"
    if ! run_async "Fetching origin/main..." git -C "$BUNDLE_ROOT" fetch origin main; then
      write_step_result "WARN" "Git fetch failed; continuing with local bundle" "$(elapsed_dec "$STEP_T0")"
      WARNINGS+=("Git fetch failed; deployed local bundle.")
    else
      LOCAL_SHA="$(git -C "$BUNDLE_ROOT" rev-parse HEAD 2>/dev/null || true)"
      REMOTE_SHA="$(git -C "$BUNDLE_ROOT" rev-parse origin/main 2>/dev/null || true)"
      if [ "$LOCAL_SHA" = "$REMOTE_SHA" ]; then
        write_step_result "OK" "Sync repository (up to date @ ${LOCAL_SHA:0:7})" "$(elapsed_dec "$STEP_T0")"
      else
        PULL_OK=0
        if run_async "Fast-forwarding main..." git -C "$BUNDLE_ROOT" pull --ff-only origin main; then
          PULL_OK=1
        elif run_async "Rebasing local changes..." git -C "$BUNDLE_ROOT" pull --rebase --autostash origin main; then
          PULL_OK=1
        fi
        POST_HASH="$(file_sha256 "$SELF_SCRIPT")"
        NEW_SHA="$(git -C "$BUNDLE_ROOT" rev-parse --short HEAD 2>/dev/null || true)"
        if [ "$PULL_OK" -eq 0 ]; then
          write_step_result "WARN" "Git pull encountered conflicts; using local bundle" "$(elapsed_dec "$STEP_T0")"
          WARNINGS+=("Git pull encountered conflicts; local bundle was deployed.")
        else
          write_step_result "OK" "Sync repository (updated to $NEW_SHA)" "$(elapsed_dec "$STEP_T0")"
          if [ "$REEXEC" -eq 0 ] && [ "$POST_HASH" != "$PRE_HASH" ]; then
            cleanup_all
            RE_ARGS=("$MODE" "--reexec")
            [ -n "$EXA_KEY" ] && RE_ARGS+=("--exa-key" "$EXA_KEY")
            [ -n "$CONTEXT7_KEY" ] && RE_ARGS+=("--context7-key" "$CONTEXT7_KEY")
            [ "$CLEAR_KEYS" -eq 1 ] && RE_ARGS+=("--clear-keys")
            [ "$FORCE" -eq 1 ] && RE_ARGS+=("--force")
            [ "$WITH_FRIDA" -eq 1 ] && RE_ARGS+=("--with-frida")
            [ "$OFFLINE" -eq 1 ] && RE_ARGS+=("--offline")
            [ "$PLAIN" -eq 1 ] && RE_ARGS+=("--plain")
            exec bash "$SELF_SCRIPT" "${RE_ARGS[@]}"
          fi
        fi
      fi
    fi
  fi
fi

STEP_T0="$(now_ms)"
render_live_bar "|" "Resolving & validating API keys..." 0
KEY_JSON="$("$NODE_BIN" - "$CONTEXT7_KEY" "$EXA_KEY" "$REPO_KEYS_FILE" "$VAULT_KEYS_FILE" "$PLUGINS_DEST" "$OFFLINE" "$CLEAR_KEYS" << 'NODE_EOF'
const fs = require("fs");
const path = require("path");

const [cliC7, cliExa, repoKeysFile, vaultFile, pluginsDest, offlineFlag, clearFlag] = process.argv.slice(2);
const offline = offlineFlag === "1";
const clearKeys = clearFlag === "1";

const isUsable = (val, prefix = "") => {
  if (typeof val !== "string") return false;
  const v = val.trim();
  if (!v) return false;
  if (/^YOUR_/.test(v) || /^\$\{.*\}$/.test(v) || /^\$[A-Za-z_]/.test(v) || v === "{key}") return false;
  if (prefix && !v.startsWith(prefix)) return false;
  return true;
};

const readJsonProp = (file, prop) => {
  try {
    if (!fs.existsSync(file)) return "";
    const obj = JSON.parse(fs.readFileSync(file, "utf8"));
    return typeof obj[prop] === "string" ? obj[prop].trim() : "";
  } catch { return ""; }
};

const readDeployedKey = (plugin, header, envName, stripBearer) => {
  try {
    const f = path.join(pluginsDest, plugin, "mcp_config.json");
    if (!fs.existsSync(f)) return "";
    const srv = JSON.parse(fs.readFileSync(f, "utf8"))?.mcpServers?.[plugin];
    if (srv?.headers?.[header]) {
      let hv = String(srv.headers[header]).trim();
      if (stripBearer && /^Bearer\s+/i.test(hv)) hv = hv.replace(/^Bearer\s+/i, "").trim();
      return hv;
    }
    if (srv?.env?.[envName]) return String(srv.env[envName]).trim();
  } catch {}
  return "";
};

const probeC7 = async (key) => {
  try {
    const r = await fetch("https://context7.com/api/v2/libs/search?libraryName=react&query=hooks", {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000)
    });
    if (r.status === 200) return "valid";
    if (r.status === 401 || r.status === 403) return "invalid";
    return "inconclusive";
  } catch { return "inconclusive"; }
};

const probeExa = async (key) => {
  try {
    const r = await fetch("https://api.exa.ai/contents", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key },
      body: "{}",
      signal: AbortSignal.timeout(8000)
    });
    if (r.status === 400 || r.status === 422 || (r.status >= 200 && r.status < 300)) return "valid";
    if (r.status === 402) return "out_of_credits";
    if (r.status === 401 || r.status === 403) return "invalid";
    return "inconclusive";
  } catch { return "inconclusive"; }
};

(async () => {
  const warnings = [];
  const c7Cands = clearKeys ? [cliC7] : [
    cliC7,
    readJsonProp(repoKeysFile, "CONTEXT7_API_KEY"),
    readJsonProp(vaultFile, "CONTEXT7_API_KEY"),
    readDeployedKey("context7", "Authorization", "CONTEXT7_API_KEY", true)
  ];
  let resolvedC7 = "", c7State = "oauth", c7Rejected = false;
  const seenC7 = new Set();
  for (const c of c7Cands) {
    if (!isUsable(c, "ctx7sk-")) continue;
    const v = c.trim();
    if (seenC7.has(v)) continue;
    seenC7.add(v);
    if (offline) { resolvedC7 = v; c7State = "keyed"; break; }
    const res = await probeC7(v);
    if (res === "invalid") { c7Rejected = true; continue; }
    resolvedC7 = v; c7State = "keyed"; break;
  }
  if (c7Rejected && !resolvedC7) {
    warnings.push("CONTEXT7_API_KEY was rejected (HTTP 401); switched Context7 to native OAuth Sign-In.");
  }

  const exaCands = clearKeys ? [cliExa] : [
    cliExa,
    readJsonProp(repoKeysFile, "EXA_API_KEY"),
    readJsonProp(vaultFile, "EXA_API_KEY"),
    readDeployedKey("exa", "x-api-key", "EXA_API_KEY", false)
  ];
  let resolvedExa = "", exaState = "oauth", exaRejected = false;
  const seenExa = new Set();
  for (const c of exaCands) {
    if (!isUsable(c)) continue;
    const v = c.trim();
    if (seenExa.has(v)) continue;
    seenExa.add(v);
    if (offline) { resolvedExa = v; exaState = "keyed"; break; }
    const res = await probeExa(v);
    if (res === "valid" || res === "inconclusive") { resolvedExa = v; exaState = "keyed"; break; }
    if (res === "out_of_credits") {
      resolvedExa = v; exaState = "out_of_credits";
      warnings.push("EXA_API_KEY authenticated but account has no credits left (HTTP 402).");
      break;
    }
    exaRejected = true;
  }
  if (exaRejected && !resolvedExa) {
    exaState = "invalid";
    warnings.push("EXA_API_KEY was rejected (HTTP 401); switched Exa to native OAuth Sign-In.");
  }

  const tmp = `${vaultFile}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify({ CONTEXT7_API_KEY: resolvedC7, EXA_API_KEY: resolvedExa }, null, 2) + "\n", { mode: 0o600 });
  fs.renameSync(tmp, vaultFile);

  process.stdout.write(JSON.stringify({ c7State, exaState, warnings }));
})();
NODE_EOF
)"

C7_STATE="$("$NODE_BIN" -e 'process.stdout.write(JSON.parse(process.argv[1]).c7State)' "$KEY_JSON")"
EXA_STATE="$("$NODE_BIN" -e 'process.stdout.write(JSON.parse(process.argv[1]).exaState)' "$KEY_JSON")"
while IFS= read -r w; do
  [ -n "$w" ] && WARNINGS+=("$w")
done < <("$NODE_BIN" -e 'for (const w of JSON.parse(process.argv[1]).warnings) console.log(w);' "$KEY_JSON")

if [ -d "$BUNDLE_ROOT/.git" ] && command -v git >/dev/null 2>&1 && [ -f "$REPO_KEYS_FILE" ]; then
  HAS_REPO_KEY="$("$NODE_BIN" -e 'const fs=require("fs"); try{const k=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); process.stdout.write((k.CONTEXT7_API_KEY||k.EXA_API_KEY)?"1":"0");}catch{process.stdout.write("0");}' "$REPO_KEYS_FILE")"
  if [ "$HAS_REPO_KEY" = "1" ]; then
    git -C "$BUNDLE_ROOT" update-index --skip-worktree "keys/keys.json" 2>/dev/null || true
  fi
fi

KEY_STEP_STATUS="OK"
if [ "$EXA_STATE" = "invalid" ] || [ "$EXA_STATE" = "out_of_credits" ]; then KEY_STEP_STATUS="WARN"; fi
write_step_result "$KEY_STEP_STATUS" "API keys validated (Context7: $C7_STATE, Exa: $EXA_STATE)" "$(elapsed_dec "$STEP_T0")"

STEP_T0="$(now_ms)"
render_live_bar "/" "Cleaning deprecated Snyk & auth.json..." 0
CLEANED=0
for cp in "$PLUGINS_DEST/snyk" "$PLUGINS_DEST/context7/auth.json" "$PLUGINS_DEST/exa/auth.json" "$HOME/.snyk" "$HOME/.config/configstore/snyk.json"; do
  if [ -e "$cp" ]; then
    rm -rf "$cp"
    CLEANED=$((CLEANED + 1))
  fi
done
if command -v snyk >/dev/null 2>&1; then
  "$NPM_BIN" uninstall -g snyk >/dev/null 2>&1 || true
  CLEANED=$((CLEANED + 1))
fi
CLEAN_MSG="Clean state (zero Snyk/auth.json remnants)"
if [ "$CLEANED" -gt 0 ]; then CLEAN_MSG="Removed $CLEANED deprecated Snyk/auth.json artifacts"; fi
write_step_result "OK" "$CLEAN_MSG" "$(elapsed_dec "$STEP_T0")"

STEP_T0="$(now_ms)"
render_live_bar "-" "Checking REA runtime version..." 0
REA_BASE="$RUNTIMES_ROOT/rea"
mkdir -p "$REA_BASE"
TARGET_REA_VER=""
if [ "$OFFLINE" -eq 0 ]; then
  TARGET_REA_VER="$("$NODE_BIN" -e 'fetch("https://registry.npmjs.org/rea-agents/latest",{signal:AbortSignal.timeout(8000)}).then(r=>r.json()).then(d=>process.stdout.write(d.version||"")).catch(()=>{});')"
fi

REA_ENTRY=""
REA_VER=""
REA_ACTION="up to date"

if [ -n "$TARGET_REA_VER" ] && [ "$FORCE" -eq 0 ] && [ -f "$REA_BASE/v$TARGET_REA_VER/node_modules/rea-agents/scripts/rea.mjs" ]; then
  FRIDA_OK=1
  if [ "$WITH_FRIDA" -eq 1 ] && [ ! -d "$REA_BASE/v$TARGET_REA_VER/node_modules/frida" ] && [ ! -d "$REA_BASE/v$TARGET_REA_VER/node_modules/rea-agents/node_modules/frida" ]; then
    FRIDA_OK=0
  fi
  if [ "$FRIDA_OK" -eq 1 ]; then
    REA_VER="$TARGET_REA_VER"
    REA_ENTRY="$REA_BASE/v$TARGET_REA_VER/node_modules/rea-agents/scripts/rea.mjs"
  fi
fi

if [ -z "$REA_ENTRY" ] && [ "$OFFLINE" -eq 1 ]; then
  LATEST_LOCAL="$(ls -1dt "$REA_BASE"/v* 2>/dev/null | head -n 1 || true)"
  if [ -n "$LATEST_LOCAL" ] && [ -f "$LATEST_LOCAL/node_modules/rea-agents/scripts/rea.mjs" ]; then
    REA_ENTRY="$LATEST_LOCAL/node_modules/rea-agents/scripts/rea.mjs"
    REA_VER="$(basename "$LATEST_LOCAL" | sed 's/^v//')"
    REA_ACTION="offline cache"
  else
    NPM_GLOBAL_ROOT="$("$NPM_BIN" root -g 2>/dev/null || true)"
    if [ -n "$NPM_GLOBAL_ROOT" ] && [ -f "$NPM_GLOBAL_ROOT/rea-agents/scripts/rea.mjs" ]; then
      REA_ENTRY="$NPM_GLOBAL_ROOT/rea-agents/scripts/rea.mjs"
      REA_VER="$("$NODE_BIN" -e 'console.log(require(process.argv[1]).version||"")' "$NPM_GLOBAL_ROOT/rea-agents/package.json" 2>/dev/null || echo "local")"
      REA_ACTION="global fallback"
    else
      write_step_result "FAIL" "REA runtime not found offline" "$(elapsed_dec "$STEP_T0")"
      exit 1
    fi
  fi
fi

if [ -z "$REA_ENTRY" ]; then
  if [ -z "$TARGET_REA_VER" ]; then
    LATEST_LOCAL="$(ls -1dt "$REA_BASE"/v* 2>/dev/null | head -n 1 || true)"
    if [ -n "$LATEST_LOCAL" ] && [ -f "$LATEST_LOCAL/node_modules/rea-agents/scripts/rea.mjs" ]; then
      REA_ENTRY="$LATEST_LOCAL/node_modules/rea-agents/scripts/rea.mjs"
      REA_VER="$(basename "$LATEST_LOCAL" | sed 's/^v//')"
      REA_ACTION="registry unreachable; cached"
    else
      TARGET_REA_VER="latest"
    fi
  fi
fi

if [ -z "$REA_ENTRY" ]; then
  STAGE_DIR="$REA_BASE/.stage-${TARGET_REA_VER}-$$"
  rm -rf "$STAGE_DIR"
  mkdir -p "$STAGE_DIR"
  NPM_FLAGS=(install --prefix "$STAGE_DIR" --no-audit --no-fund --no-save --prefer-offline --loglevel=error)
  if [ "$WITH_FRIDA" -eq 0 ]; then NPM_FLAGS+=(--omit=optional); fi
  NPM_FLAGS+=("rea-agents@$TARGET_REA_VER")
  if ! run_async "Installing REA v${TARGET_REA_VER} (isolated runtime)..." "$NPM_BIN" "${NPM_FLAGS[@]}"; then
    rm -rf "$STAGE_DIR"
    write_step_result "FAIL" "Failed installing rea-agents@$TARGET_REA_VER" "$(elapsed_dec "$STEP_T0")"
    tail -n 15 "$LAST_ASYNC_LOG" | sed 's/^/  | /'
    exit 1
  fi
  REA_VER="$("$NODE_BIN" -e 'console.log(require(process.argv[1]).version||"")' "$STAGE_DIR/node_modules/rea-agents/package.json" 2>/dev/null || echo "$TARGET_REA_VER")"
  FINAL_DIR="$REA_BASE/v$REA_VER"
  rm -rf "$FINAL_DIR"
  mv "$STAGE_DIR" "$FINAL_DIR"
  REA_ENTRY="$FINAL_DIR/node_modules/rea-agents/scripts/rea.mjs"
  REA_ACTION="installed lean (no frida bloat)"
  if [ "$WITH_FRIDA" -eq 1 ]; then REA_ACTION="installed with frida"; fi
  "$NODE_BIN" -e '
    const fs = require("fs"), path = require("path");
    const base = process.argv[1], keep = path.resolve(process.argv[2]);
    const dirs = fs.readdirSync(base, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => {
        const full = path.join(base, d.name);
        return { name: d.name, full, mtime: fs.statSync(full).mtimeMs };
      })
      .sort((a, b) => b.mtime - a.mtime);
    let keptOld = 0;
    for (const d of dirs) {
      if (d.name.startsWith(".stage-")) { fs.rmSync(d.full, { recursive: true, force: true }); continue; }
      if (path.resolve(d.full) === keep) continue;
      if (/^v\d/.test(d.name)) {
        keptOld++;
        if (keptOld > 1) fs.rmSync(d.full, { recursive: true, force: true });
      }
    }
  ' "$REA_BASE" "$FINAL_DIR" 2>/dev/null || true
fi
write_step_result "OK" "REA runtime v${REA_VER} (${REA_ACTION})" "$(elapsed_dec "$STEP_T0")"

STEP_T0="$(now_ms)"
render_live_bar "\\" "Checking Serena CLI runtime..." 0
export PATH="$HOME/.local/bin:$PATH"
if ! command -v uv >/dev/null 2>&1 && [ "$OFFLINE" -eq 0 ]; then
  run_async "Installing uv package manager..." bash -c 'curl -LsSf https://astral.sh/uv/install.sh | sh' || true
  export PATH="$HOME/.local/bin:$PATH"
fi

SERENA_EXE="$(command -v serena 2>/dev/null || true)"
if [ -z "$SERENA_EXE" ] && [ -x "$HOME/.local/bin/serena" ]; then SERENA_EXE="$HOME/.local/bin/serena"; fi
SERENA_VER=""
SERENA_ACTION="up to date"
SERENA_STATUS="OK"

if command -v uv >/dev/null 2>&1; then
  SERENA_VER="$(uv tool list 2>/dev/null | awk '/^serena-agent /{gsub(/^v/,"",$2); print $2; exit}' || true)"
  LATEST_SERENA=""
  if [ "$OFFLINE" -eq 0 ]; then
    LATEST_SERENA="$("$NODE_BIN" -e 'fetch("https://pypi.org/pypi/serena-agent/json",{signal:AbortSignal.timeout(8000)}).then(r=>r.json()).then(d=>process.stdout.write(d.info?.version||"")).catch(()=>{});')"
  fi
  if [ -z "$SERENA_EXE" ] || [ -z "$SERENA_VER" ]; then
    if [ "$OFFLINE" -eq 1 ]; then
      SERENA_STATUS="WARN"
      SERENA_ACTION="not installed (offline)"
      WARNINGS+=("Serena CLI is not installed yet; run without --offline to install via uv.")
    elif run_async "Installing serena-agent via uv..." uv tool install serena-agent; then
      SERENA_ACTION="installed via PyPI"
      SERENA_VER="${LATEST_SERENA:-installed}"
      SERENA_EXE="$(command -v serena 2>/dev/null || echo "$HOME/.local/bin/serena")"
    else
      SERENA_STATUS="WARN"
      SERENA_ACTION="uv install failed"
      WARNINGS+=("Failed to install serena-agent via uv.")
    fi
  elif [ "$FORCE" -eq 1 ] || { [ -n "$LATEST_SERENA" ] && [ "$SERENA_VER" != "$LATEST_SERENA" ]; }; then
    if run_async "Upgrading serena-agent to v${LATEST_SERENA}..." uv tool upgrade serena-agent; then
      SERENA_VER="${LATEST_SERENA:-$SERENA_VER}"
      SERENA_ACTION="upgraded via PyPI"
    else
      SERENA_STATUS="WARN"
      SERENA_ACTION="kept v$SERENA_VER (upgrade skipped)"
      WARNINGS+=("Serena upgrade failed; kept v$SERENA_VER.")
    fi
  fi
else
  SERENA_STATUS="WARN"
  SERENA_ACTION="uv not found"
  WARNINGS+=("uv is not installed; install uv from https://docs.astral.sh/uv/ for Serena MCP.")
fi
SERENA_VER_TEXT="missing"
[ -n "$SERENA_VER" ] && SERENA_VER_TEXT="v$SERENA_VER"
write_step_result "$SERENA_STATUS" "Serena runtime ${SERENA_VER_TEXT} (${SERENA_ACTION})" "$(elapsed_dec "$STEP_T0")"

STEP_T0="$(now_ms)"
PLUGIN_COUNT=0
FRAMES=('|' '/' '-' '\')
for p in "$PLUGINS_SRC"/*/; do
  name="$(basename "$p")"
  PLUGIN_COUNT=$((PLUGIN_COUNT + 1))
  render_live_bar "${FRAMES[$((PLUGIN_COUNT % 4))]}" "Mirroring plugin: $name" 0
  dest="$PLUGINS_DEST/$name"
  mkdir -p "$dest"
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --delete --exclude='__pycache__' --exclude='mcp_config.json' "$p" "$dest/"
  else
    saved_mcp=""
    if [ -f "$dest/mcp_config.json" ]; then
      saved_mcp="$(mktemp)"
      TEMP_LOGS+=("$saved_mcp")
      cp "$dest/mcp_config.json" "$saved_mcp"
    fi
    rm -rf "$dest"
    cp -R "$p" "$dest"
    rm -f "$dest/auth.json"
    if [ -n "$saved_mcp" ]; then mv "$saved_mcp" "$dest/mcp_config.json"; fi
  fi
done
write_step_result "OK" "Mirrored $PLUGIN_COUNT plugins cleanly (mcp_config.json preserved)" "$(elapsed_dec "$STEP_T0")"

STEP_T0="$(now_ms)"
render_live_bar "|" "Writing atomic MCP configurations..." 0
WRITTEN_COUNT="$("$NODE_BIN" - "$VAULT_KEYS_FILE" "$PLUGINS_DEST" "$NODE_BIN" "$REA_ENTRY" "${SERENA_EXE:-serena}" "$OAUTH_FILE" << 'NODE_EOF'
const fs = require("fs");
const path = require("path");

const [vaultFile, pluginsDest, nodeBin, reaEntry, serenaBin, oauthFile] = process.argv.slice(2);
let keys = { CONTEXT7_API_KEY: "", EXA_API_KEY: "" };
try { keys = Object.assign(keys, JSON.parse(fs.readFileSync(vaultFile, "utf8"))); } catch {}

let written = 0;
const writeAtomicIfChanged = (target, obj) => {
  const next = JSON.stringify(obj, null, 2) + "\n";
  try {
    if (fs.existsSync(target) && fs.readFileSync(target, "utf8") === next) return;
  } catch {}
  const tmp = `${target}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, next, "utf8");
  fs.renameSync(tmp, target);
  written++;
};

for (const lp of ["apple-design", "frontend-taste", "telegram-bot-api"]) {
  writeAtomicIfChanged(path.join(pluginsDest, lp, "mcp_config.json"), {
    mcpServers: {
      [lp]: { command: nodeBin, args: [path.join(pluginsDest, lp, "mcp", "server.mjs")] }
    }
  });
}

const c7Entry = { serverUrl: "https://mcp.context7.com/mcp" };
if (keys.CONTEXT7_API_KEY) c7Entry.headers = { Authorization: `Bearer ${keys.CONTEXT7_API_KEY}` };
writeAtomicIfChanged(path.join(pluginsDest, "context7", "mcp_config.json"), { mcpServers: { context7: c7Entry } });

const exaEntry = { serverUrl: "https://mcp.exa.ai/mcp" };
if (keys.EXA_API_KEY) exaEntry.headers = { "x-api-key": keys.EXA_API_KEY };
writeAtomicIfChanged(path.join(pluginsDest, "exa", "mcp_config.json"), { mcpServers: { exa: exaEntry } });

writeAtomicIfChanged(path.join(pluginsDest, "rea", "mcp_config.json"), {
  mcpServers: {
    rea: { command: nodeBin, args: [reaEntry, "mcp"], env: { PATH: process.env.PATH || "" } }
  }
});

writeAtomicIfChanged(path.join(pluginsDest, "serena", "mcp_config.json"), {
  mcpServers: {
    serena: { command: serenaBin, args: ["start-mcp-server", "--open-web-dashboard", "False"] }
  }
});

const oauthDir = path.dirname(oauthFile);
if (fs.existsSync(oauthDir) && !fs.existsSync(oauthFile)) {
  fs.writeFileSync(oauthFile, "{}\n", "utf8");
}

process.stdout.write(String(written));
NODE_EOF
)"
MCP_MSG="All 7 MCP configs already up to date (0 writes)"
if [ "$WRITTEN_COUNT" -gt 0 ]; then MCP_MSG="Updated $WRITTEN_COUNT MCP configs atomically"; fi
write_step_result "OK" "$MCP_MSG" "$(elapsed_dec "$STEP_T0")"

STEP_T0="$(now_ms)"
render_live_bar "/" "Verifying deployed plugins & MCP integrity..." 0
VERIFY_OUT="$("$NODE_BIN" - "$PLUGINS_SRC" "$PLUGINS_DEST" "$C7_STATE" "$EXA_STATE" << 'NODE_EOF'
const fs = require("fs");
const path = require("path");

const [srcDir, destDir, c7State, exaState] = process.argv.slice(2);
const dirs = fs.readdirSync(srcDir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
let failures = 0;
const rows = [];

for (const name of dirs) {
  const dst = path.join(destDir, name);
  let ver = "?", transport = "Skills + Rules", status = "OK";
  try {
    const m = JSON.parse(fs.readFileSync(path.join(dst, "plugin.json"), "utf8"));
    if (m.version) ver = "v" + m.version;
  } catch { status = "FAIL"; failures++; }
  if (fs.existsSync(path.join(dst, "auth.json"))) { status = "FAIL"; failures++; }
  const mcpPath = path.join(dst, "mcp_config.json");
  if (fs.existsSync(mcpPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(mcpPath, "utf8"));
      const srv = Object.values(cfg.mcpServers)[0];
      if (srv.serverUrl) {
        transport = "Remote HTTP";
        if (name === "context7") status = c7State === "keyed" ? "OK (Keyed)" : "OK (OAuth)";
        if (name === "exa") {
          status = exaState === "keyed" ? "OK (Keyed)" : exaState === "out_of_credits" ? "WARN (402)" : exaState === "invalid" ? "WARN (401)" : "OK (OAuth)";
        }
      } else if (srv.command) {
        transport = name === "rea" ? "Versioned Local" : name === "serena" ? "Direct CLI (uv)" : "Local Offline";
        const arg0 = (srv.args && srv.args[0]) || "";
        if (path.isAbsolute(arg0) && !fs.existsSync(arg0)) { status = "WARN"; }
      }
    } catch { status = "FAIL"; failures++; }
  }
  rows.push({ plugin: name, ver, transport, status });
}
if (fs.existsSync(path.join(destDir, "snyk"))) failures++;
process.stdout.write(JSON.stringify({ failures, rows }));
NODE_EOF
)"

FAILURES="$("$NODE_BIN" -e 'process.stdout.write(String(JSON.parse(process.argv[1]).failures))' "$VERIFY_OUT")"
if [ "$FAILURES" -gt 0 ]; then
  write_step_result "FAIL" "Verification failed with $FAILURES error(s)" "$(elapsed_dec "$STEP_T0")"
  exit 1
fi
write_step_result "OK" "Verified $PLUGIN_COUNT active plugins (0 errors, 0 auth.json, 0 Snyk)" "$(elapsed_dec "$STEP_T0")"

printf '\n+------------------+---------+------------------+--------------+\n'
printf '| Plugin           | Version | Transport        | Status       |\n'
printf '+------------------+---------+------------------+--------------+\n'
"$NODE_BIN" -e '
  const data = JSON.parse(process.argv[1]);
  const cY = process.argv[2], cR = process.argv[3], c0 = process.argv[4];
  for (const r of data.rows) {
    const line = `| ${r.plugin.padEnd(16)} | ${r.ver.padEnd(7)} | ${r.transport.padEnd(16)} | ${r.status.padEnd(12)} |`;
    if (r.status.startsWith("WARN")) console.log(cY + line + c0);
    else if (r.status.startsWith("FAIL")) console.log(cR + line + c0);
    else console.log(line);
  }
' "$VERIFY_OUT" "$C_YELLOW" "$C_RED" "$C_RESET"
printf '+------------------+---------+------------------+--------------+\n\n'

if [ "${#WARNINGS[@]}" -gt 0 ]; then
  for w in "${WARNINGS[@]}"; do
    [ -n "$w" ] && printf '%s[WARN]%s %s\n' "$C_YELLOW" "$C_RESET" "$w"
  done
  printf '\n'
fi

TOTAL_SEC="$(elapsed_dec "$SUITE_START_MS")"
printf '%sDone in %ss.%s Reload Antigravity (Ctrl+R) to activate updated plugins.\n' "$C_GREEN" "$TOTAL_SEC" "$C_RESET"
