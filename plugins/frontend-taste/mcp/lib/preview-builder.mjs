import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, "../..");

const MIME_BY_EXT = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
  ".woff": "font/woff"
};

const BLANK_IMG = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const SANDBOX_STORAGE_SHIM = `(()=>{const mk=()=>{const m=new Map();return{get length(){return m.size;},key:i=>[...m.keys()][i]??null,getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k)),clear:()=>m.clear()};};for(const k of["localStorage","sessionStorage"]){try{void window[k];}catch{Object.defineProperty(window,k,{configurable:true,value:mk()});}}})();`;

export function readShowcaseAssetDataUrl(siteSlug, relPath) {
  if (!siteSlug || !/^[a-z0-9-]+$/i.test(siteSlug)) return null;
  const clean = String(relPath || "").split(/[?#]/)[0].replace(/^\/+/, "").replace(/^\.\//, "");
  if (!clean) return null;
  const siteDir = path.resolve(PLUGIN_ROOT, "showcase", "sites", siteSlug);
  const candidates = [
    path.resolve(siteDir, clean),
    path.resolve(siteDir, "assets", path.basename(clean)),
    path.resolve(PLUGIN_ROOT, "showcase", "assets", path.basename(clean))
  ];
  for (const abs of candidates) {
    if (!abs.startsWith(path.resolve(PLUGIN_ROOT, "showcase"))) continue;
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      const uri = readDataUri(abs, 960000);
      if (uri) return uri;
    }
  }
  return null;
}

const dataUriCache = new Map();

function readDataUri(absPath, maxBytes = 960000) {
  const norm = path.resolve(absPath);
  if (!norm.startsWith(PLUGIN_ROOT)) return null;
  const cached = dataUriCache.get(norm);
  if (cached !== undefined) return cached;
  if (!fs.existsSync(norm) || !fs.statSync(norm).isFile()) {
    dataUriCache.set(norm, null);
    return null;
  }
  const sz = fs.statSync(norm).size;
  if (sz > maxBytes) return null;
  const ext = path.extname(norm).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (!mime) return null;
  const uri = `data:${mime};base64,${fs.readFileSync(norm).toString("base64")}`;
  if (dataUriCache.size > 400) dataUriCache.clear();
  dataUriCache.set(norm, uri);
  return uri;
}

export function stripEsModuleSyntax(src, defaultName) {
  return String(src || "")
    .replace(/\bimport\.meta\.url\b/g, "(location.href.startsWith(\"http\")?location.href:\"https://local.invalid/\")")
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, "")
    .replace(/^\s*import\s+['"][^'"]+['"];?\s*$/gm, "")
    .replace(/^\s*export\s*\{[^}]*\};?\s*$/gm, "")
    .replace(/^\s*export\s+default\s+/gm, defaultName ? `const ${defaultName} = ` : "")
    .replace(/^\s*export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, "");
}

export const stripExternalFontLinks = (html) => String(html || "")
  .replace(/<link[^>]+fonts\.g(?:oogleapis|static)\.com[^>]*>/gi, "");

const safeScript = (js) => String(js || "").replace(/<\/script>/gi, "<\\/script>");

function resolveLocalFile(ref, baseDirAbs, siteSlug = null) {
  if (!ref || /^(?:https?:|data:|blob:|javascript:|mailto:|#)/i.test(ref)) return null;
  const clean = ref.split(/[?#]/)[0].trim();
  if (!clean) return null;
  let candidate;
  if (siteSlug && clean.startsWith(`/sites/${siteSlug}/`)) {
    candidate = path.resolve(PLUGIN_ROOT, "showcase", "sites", siteSlug, clean.slice(`/sites/${siteSlug}/`.length));
  } else if (clean.startsWith("/")) {
    candidate = path.resolve(baseDirAbs, clean.slice(1));
  } else {
    candidate = path.resolve(baseDirAbs, clean);
  }
  if (!candidate.startsWith(PLUGIN_ROOT)) return null;
  return fs.existsSync(candidate) && fs.statSync(candidate).isFile() ? candidate : null;
}

function inlineCssUrls(css, cssDirAbs, siteSlug, budget) {
  let cleaned = String(css || "");
  if (siteSlug === "zenith-saas") {
    cleaned = cleaned.replace(/@font-face\s*\{[^}]*\/_next\/static\/media\/[^}]*\}/gi, "");
  }
  return cleaned.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (full, q, ref) => {
    if (/^(?:https?:|data:|#)/i.test(ref)) return full;
    if (/\.(?:woff2?|ttf|otf|eot)(?:[?#]|$)/i.test(ref)) return full;
    const abs = resolveLocalFile(ref, cssDirAbs, siteSlug);
    if (!abs) return full;
    const sz = fs.statSync(abs).size;
    if (budget.used + sz > budget.max) return full;
    const uri = readDataUri(abs, 180000);
    if (!uri) return full;
    budget.used += sz;
    return `url("${uri}")`;
  });
}

function transformSingleModule(src, dir, keyFor) {
  const exportedNames = [];
  let hasDefault = false;
  let code = String(src || "").replace(
    /\bimport\.meta\.url\b/g,
    "(location.href.startsWith(\"http\")?location.href:\"https://local.invalid/\")"
  );

  code = code.replace(
    /^\s*import\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\s+['"](\.[^'"]+)['"];?\s*$/gm,
    (_, ns, rel) => `const ${ns}=__M[${JSON.stringify(keyFor(dir, rel))}];`
  );
  code = code.replace(
    /^\s*import\s+([A-Za-z_$][\w$]*)\s*,\s*\{([\s\S]*?)\}\s*from\s+['"](\.[^'"]+)['"];?\s*$/gm,
    (_, def, named, rel) => {
      const k = JSON.stringify(keyFor(dir, rel));
      const destruct = named.replace(/\bas\b/g, ":");
      return `const ${def}=__M[${k}].default;const {${destruct}}=__M[${k}];`;
    }
  );
  code = code.replace(
    /^\s*import\s+\{([\s\S]*?)\}\s*from\s+['"](\.[^'"]+)['"];?\s*$/gm,
    (_, named, rel) => {
      const k = JSON.stringify(keyFor(dir, rel));
      const destruct = named.replace(/\bas\b/g, ":");
      return `const {${destruct}}=__M[${k}];`;
    }
  );
  code = code.replace(
    /^\s*import\s+([A-Za-z_$][\w$]*)\s+from\s+['"](\.[^'"]+)['"];?\s*$/gm,
    (_, def, rel) => `const ${def}=__M[${JSON.stringify(keyFor(dir, rel))}].default;`
  );
  code = code.replace(/^\s*import\s+['"](\.[^'"]+)['"];?\s*$/gm, "");
  code = code.replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, "");

  code = code.replace(/^\s*export\s+default\s+/gm, () => {
    hasDefault = true;
    return "__EX.default = ";
  });
  code = code.replace(
    /^\s*export\s+(async\s+function|function|class)\s+([A-Za-z_$][\w$]*)/gm,
    (_, kw, name) => {
      exportedNames.push([name, name]);
      return `${kw} ${name}`;
    }
  );
  code = code.replace(
    /^\s*export\s+(const|let|var)\s+([A-Za-z_$][\w$]*)/gm,
    (_, kw, name) => {
      exportedNames.push([name, name]);
      return `${kw} ${name}`;
    }
  );
  code = code.replace(/^\s*export\s*\{([^}]+)\};?\s*$/gm, (_, list) => {
    for (const part of list.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const m = trimmed.match(/^([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/);
      if (m) exportedNames.push([m[2] || m[1], m[1]]);
    }
    return "";
  });

  const footer = exportedNames.map(([asName, localName]) => `__EX[${JSON.stringify(asName)}]=${localName};`).join("");
  return `(()=>{const __EX={};${code}\n${footer}${hasDefault ? "" : ""}\nreturn __EX;})()`;
}

function bundleLocalModuleGraph(entryAbs) {
  const visited = new Set();
  const blocks = [];
  const keyFor = (fromDir, rel) => path.relative(PLUGIN_ROOT, path.resolve(fromDir, rel)).replace(/\\/g, "/");

  const walk = (abs) => {
    const norm = path.resolve(abs);
    if (visited.has(norm) || !norm.startsWith(PLUGIN_ROOT) || !fs.existsSync(norm)) return;
    visited.add(norm);
    const src = fs.readFileSync(norm, "utf8");
    const dir = path.dirname(norm);
    for (const m of src.matchAll(/^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"](\.[^'"]+)['"];?/gm)) {
      walk(path.resolve(dir, m[1]));
    }
    const key = path.relative(PLUGIN_ROOT, norm).replace(/\\/g, "/");
    blocks.push(`__M[${JSON.stringify(key)}]=${transformSingleModule(src, dir, keyFor)};`);
  };

  walk(entryAbs);
  return `(()=>{const __M={};\n${blocks.join("\n")}\n})();`;
}

function buildAssetInterceptorScript(assetMap, siteSlug = null) {
  const entries = Object.keys(assetMap || {});
  if (!entries.length && !siteSlug) return "";
  const reqLine = `const req=(raw,cb)=>{const hit=norm(raw);if(hit){cb(hit);return true;}if(!SITE||!isLocalAsset(raw))return false;const k=cleanKey(raw);if(!k)return false;if(!pending.has(k)){pending.set(k,[cb]);try{window.parent&&window.parent.postMessage({type:"ft-asset-req",site:SITE,path:k},"*");}catch{}}else{pending.get(k).push(cb);}return true;};window.__ftResolve=(u,cb)=>{if(!req(u,cb))cb(norm(u)||BLANK);};`;
  return `(()=>{const M=${JSON.stringify(assetMap || {})};const SITE=${JSON.stringify(siteSlug || "")};const BLANK=${JSON.stringify(BLANK_IMG)};const pending=new Map();const isLocalAsset=s=>{if(!s||typeof s!=="string")return false;if(/^(?:data:|blob:|javascript:|mailto:|#)/i.test(s))return false;if(/^https?:\\/\\//i.test(s)&&!/^https?:\\/\\/(?:127\\.0\\.0\\.1|localhost|local\\.invalid)/i.test(s))return false;return /\\.(?:webp|png|jpe?g|svg|gif|avif|ico|mp3)(?:[?#]|$)/i.test(s);};const cleanKey=s=>{if(!s||typeof s!=="string")return "";let c=s.replace(/^https?:\\/\\/[^/]+/i,"").split(/[?#]/)[0];if(SITE&&c.startsWith("/sites/"+SITE+"/"))c=c.slice(("/sites/"+SITE+"/").length);return c.replace(/^\\.\\//,"").replace(/^\\//,"");};const norm=s=>{if(!s||typeof s!=="string")return null;const c=cleanKey(s);return M[s]||M[c]||M["/"+c]||M[c.split("/").pop()]||null;};${reqLine}window.addEventListener("message",e=>{const d=e.data;if(!d||d.type!=="ft-asset-res"||!d.path)return;const u=d.dataUrl||"";if(u){M[d.path]=u;M[d.path.split("/").pop()]=u;}const cbs=pending.get(d.path);pending.delete(d.path);if(cbs&&u)for(const fn of cbs){try{fn(u);}catch{}}});const dImg=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");const setRealSrc=(el,u)=>{if(dImg&&dImg.set)dImg.set.call(el,u);else origSet.call(el,"src",u);};const origSet=Element.prototype.setAttribute;const fixImg=el=>{if(!el||el.tagName!=="IMG")return;const fs=el.getAttribute("data-ft-src");const r=fs||el.getAttribute("src");if(!r||r.startsWith("data:"))return;const hit=norm(r);if(hit){el.removeAttribute("data-ft-src");setRealSrc(el,hit);return;}if(req(r,u=>{el.removeAttribute("data-ft-src");setRealSrc(el,u);})){el.setAttribute("data-ft-src",r);if(!el.getAttribute("src")||!el.getAttribute("src").startsWith("data:"))setRealSrc(el,BLANK);}};if(dImg&&dImg.set){Object.defineProperty(HTMLImageElement.prototype,"src",{configurable:true,get(){return dImg.get.call(this);},set(v){const hit=norm(v);if(hit){dImg.set.call(this,hit);return;}if(req(v,u=>dImg.set.call(this,u))){dImg.set.call(this,BLANK);return;}dImg.set.call(this,v);}});}Element.prototype.setAttribute=function(k,v){if(k&&k.toLowerCase()==="src"&&this.tagName==="IMG"){const hit=norm(v);if(hit)return origSet.call(this,k,hit);if(req(v,u=>setRealSrc(this,u))){origSet.call(this,"data-ft-src",String(v));return origSet.call(this,k,BLANK);}}return origSet.call(this,k,v);};const dHtml=Object.getOwnPropertyDescriptor(Element.prototype,"innerHTML");if(dHtml&&dHtml.set){Object.defineProperty(Element.prototype,"innerHTML",{configurable:true,get(){return dHtml.get.call(this);},set(v){let s=String(v);if(s.includes("<img")||s.includes("url(")){s=s.replace(/(<img\\b[^>]*?\\b)src=(["'])([^"']+)\\2/gi,(full,pre,q,u)=>{if(u.startsWith("data:"))return full;const hit=norm(u);if(hit)return pre+"src="+q+hit+q;if(isLocalAsset(u))return pre+"data-ft-src="+q+u+q+" src="+q+BLANK+q;return full;});}dHtml.set.call(this,s);scan(this);}});}const rewriteCssVal=(styleObj,prop,val,apply)=>{if(typeof val!=="string"||!val.includes("url("))return apply(val);let needsAsync=false;let asyncRef=null;const replaced=val.replace(/url\\(\\s*(["']?)([^)"']+)\\1\\s*\\)/gi,(full,q,u)=>{if(u.startsWith("data:")||u.startsWith("#"))return full;const hit=norm(u);if(hit)return 'url("'+hit+'")';if(isLocalAsset(u)){needsAsync=true;asyncRef=u;return "none";}return full;});apply(replaced);if(needsAsync&&asyncRef)req(asyncRef,u=>apply('url("'+u+'")'));};for(const prop of["maskImage","webkitMaskImage","backgroundImage"]){const dp=Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype,prop);if(dp&&dp.set){Object.defineProperty(CSSStyleDeclaration.prototype,prop,{configurable:true,get(){return dp.get.call(this);},set(v){rewriteCssVal(this,prop,v,nv=>dp.set.call(this,nv));}});}}const origSetProp=CSSStyleDeclaration.prototype.setProperty;CSSStyleDeclaration.prototype.setProperty=function(p,v,pr){if(/^(?:-webkit-)?mask(?:-image)?$|^background(?:-image)?$/i.test(String(p))&&typeof v==="string"&&v.includes("url(")){rewriteCssVal(this,p,v,nv=>origSetProp.call(this,p,nv,pr));return;}return origSetProp.call(this,p,v,pr);};const origFetch=window.fetch;if(origFetch&&SITE){window.fetch=function(input,init){const u=typeof input==="string"?input:(input&&input.url)||"";if(isLocalAsset(u)){const hit=norm(u);if(hit)return origFetch(hit);return new Promise(res=>{req(u,du=>origFetch(du).then(res).catch(()=>res(new Response("",{status:204}))));setTimeout(()=>res(new Response("",{status:204})),1500);});}return origFetch.call(this,input,init);};}const scan=root=>{if(!root||!root.querySelectorAll)return;root.querySelectorAll("img[data-ft-src],img[src]").forEach(fixImg);};const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==="attributes")fixImg(m.target);else for(const n of m.addedNodes){if(n.nodeType===1){fixImg(n);scan(n);}}}});const boot=()=>{scan(document);mo.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["src","data-ft-src"]});};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();})();`;
}

function collectSiteAssetMap(siteDirAbs, siteSlug, maxTotalBytes = 940000) {
  const map = {};
  let used = 0;
  const addKey = (key, abs, cap = 260000) => {
    if (!fs.existsSync(abs)) return false;
    const sz = fs.statSync(abs).size;
    if (sz > cap || used + sz > maxTotalBytes) return false;
    const uri = readDataUri(abs, cap);
    if (!uri) return false;
    map[key] = uri;
    used += sz;
    return true;
  };

  if (siteSlug === "atlas-glass") {
    const dusk = path.join(siteDirAbs, "assets", "coastal-dusk.webp");
    if (fs.existsSync(dusk)) {
      const uri = readDataUri(dusk, 260000);
      if (uri) {
        map["assets/background.jpg"] = uri;
        map["assets/coastal-dusk.webp"] = uri;
        map["assets/coastal-mist.jpg"] = uri;
      }
    }
    return map;
  }

  const assetsRoot = path.join(siteDirAbs, "assets");
  if (!fs.existsSync(assetsRoot)) return map;
  const all = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(?:webp|png|jpg|jpeg|svg)$/i.test(e.name)) {
        const rel = path.relative(siteDirAbs, p).replace(/\\/g, "/");
        if (siteSlug === "pour-club" && rel.endsWith(".webp") && !rel.endsWith("-cut.webp")) continue;
        all.push({ rel, p, sz: fs.statSync(p).size });
      }
    }
  };
  walk(assetsRoot);

  const priority = (rel) => {
    if (/mark\.svg$|logo\.svg$/i.test(rel)) return 0;
    if (siteSlug === "aura-parfum") {
      if (/sheikh-zayed/i.test(rel)) return 1;
      if (/-(bg|cap|atomizer)\.webp$/i.test(rel)) return 2;
      if (/-(bottle|body)\.webp$/i.test(rel)) return 3;
      return 4;
    }
    if (/cut\.webp$|salmon-sensation|crimson-tuna|emerald-dragon|golden-tempura|midnight-maki|tokyo-signature|visa|master-card|american-express|product-[1-9]\.png$|avatar-[1-9]\.png$/i.test(rel)) return 1;
    return 2;
  };
  all.sort((a, b) => priority(a.rel) - priority(b.rel) || a.sz - b.sz);

  for (const item of all) {
    addKey(item.rel, item.p, 260000);
  }
  return map;
}

function inlineHtmlLocalAssets(html, baseDirAbs, opts = {}) {
  const { siteSlug = null, prependCss = "", extraCss = "", stripNextHydration = false, maxImgBudget = 2200000, assetMap = null } = opts;
  const budget = { used: 0, max: maxImgBudget };
  let out = stripExternalFontLinks(html);

  if (stripNextHydration) {
    out = out
      .replace(/<link[^>]+rel=["']preload["'][^>]*>/gi, "")
      .replace(/<script[^>]+src=["'][^"']*\/_next\/static\/[^"']*["'][^>]*><\/script>/gi, "")
      .replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*?(?:__next_f|__NEXT_DATA__|next_error|\/sites\/zenith-saas)(?:(?!<\/script>)[\s\S])*?<\/script>/gi, "");
  }

  out = out.replace(/<link\b[^>]+rel=["'](?:icon|shortcut icon|apple-touch-icon|preload)["'][^>]*>/gi, "");

  out = out.replace(/<link\b([^>]+)>/gi, (full, attrs) => {
    if (!/rel=["']stylesheet["']/i.test(attrs)) return full;
    const hm = attrs.match(/href=["']([^"']+)["']/i);
    if (!hm || /^(?:https?:|data:)/i.test(hm[1])) return full;
    const abs = resolveLocalFile(hm[1], baseDirAbs, siteSlug);
    if (!abs) return "";
    const cssText = inlineCssUrls(fs.readFileSync(abs, "utf8"), path.dirname(abs), siteSlug, budget);
    return `<style>${cssText}</style>`;
  });

  const dedupMap = assetMap ? { ...assetMap } : {};
  const imgSrcCounts = new Map();
  for (const m of out.matchAll(/<img\b[^>]*?\bsrc=["']([^"']+)["']/gi)) {
    const src = m[1];
    if (/^(?:https?:|data:|blob:)/i.test(src)) continue;
    imgSrcCounts.set(src, (imgSrcCounts.get(src) || 0) + 1);
  }
  const seenDedupAbs = new Set();
  for (const [src, cnt] of imgSrcCounts.entries()) {
    if (cnt < 2 || dedupMap[src]) continue;
    const abs = resolveLocalFile(src, baseDirAbs, siteSlug);
    if (!abs || seenDedupAbs.has(abs)) continue;
    const sz = fs.statSync(abs).size;
    if (budget.used + sz > budget.max) continue;
    const uri = readDataUri(abs, 960000);
    if (!uri) continue;
    seenDedupAbs.add(abs);
    budget.used += sz;
    dedupMap[src] = uri;
  }

  out = out.replace(/<img\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*)>/gi, (full, pre, src, post) => {
    if (/^(?:https?:|data:|blob:)/i.test(src)) return full;
    if (dedupMap[src] && imgSrcCounts.get(src) >= 2) {
      return `<img${pre}data-ft-src="${src}" src="${BLANK_IMG}"${post}>`;
    }
    if (dedupMap[src] || dedupMap[src.replace(/^\.\//, "")]) {
      const uri = dedupMap[src] || dedupMap[src.replace(/^\.\//, "")];
      return `<img${pre}src="${uri}"${post}>`;
    }
    const abs = resolveLocalFile(src, baseDirAbs, siteSlug);
    if (!abs) {
      return siteSlug ? `<img${pre}data-ft-src="${src}" src="${BLANK_IMG}"${post}>` : full;
    }
    const sz = fs.statSync(abs).size;
    if (budget.used + sz > budget.max) {
      return siteSlug ? `<img${pre}data-ft-src="${src}" src="${BLANK_IMG}"${post}>` : full;
    }
    const uri = readDataUri(abs, 960000);
    if (!uri) return siteSlug ? `<img${pre}data-ft-src="${src}" src="${BLANK_IMG}"${post}>` : full;
    budget.used += sz;
    return `<img${pre}src="${uri}"${post}>`;
  });

  out = out.replace(/(data-moment-opts=)(['"])([\s\S]*?)\2/gi, (full, attr, q, jsonText) => {
    if (!/"image"\s*:\s*"(?:\.\.?\/|[^"/:]+\/)/.test(jsonText)) return full;
    const replaced = jsonText.replace(/("image"\s*:\s*")([^"]+)(")/i, (im, p1, ref, p3) => {
      if (dedupMap[ref]) return `${p1}${dedupMap[ref]}${p3}`;
      const abs = resolveLocalFile(ref, baseDirAbs, siteSlug);
      if (!abs) return im;
      const uri = readDataUri(abs, 960000);
      return uri ? `${p1}${uri}${p3}` : im;
    });
    return `${attr}${q}${replaced}${q}`;
  });

  if (!stripNextHydration) {
    out = out.replace(/<script\b([^>]*?)\bsrc=["']([^"']+)["']([^>]*)><\/script>/gi, (full, pre, src, post) => {
      if (/^(?:https?:|data:)/i.test(src)) return "";
      const abs = resolveLocalFile(src, baseDirAbs, siteSlug);
      if (!abs) return "";
      const isMod = /type=["']module["']/i.test(pre + post);
      if (isMod) {
        let bundled = bundleLocalModuleGraph(abs);
        if (siteSlug === "aura-parfum") {
          bundled = bundled.replace(
            /const resolvedUrl = new URL\(world\.body, document\.baseURI\)\.href;\s*const maskVal = `url\("\$\{resolvedUrl\}"\)`;\s*if \(opticsEl\) \{ opticsEl\.style\.webkitMaskImage = maskVal; opticsEl\.style\.maskImage = maskVal; \}/g,
            'if (opticsEl && window.__ftResolve) { window.__ftResolve(world.body, (du) => { const mv = `url("${du}")`; opticsEl.style.webkitMaskImage = mv; opticsEl.style.maskImage = mv; }); }'
          );
        }
        return `<script>${safeScript(bundled)}<\/script>`;
      }
      const raw = fs.readFileSync(abs, "utf8");
      return `<script>${safeScript(raw)}<\/script>`;
    });
  }

  const startInject = [`<script>${safeScript(SANDBOX_STORAGE_SHIM)}<\/script>`];
  if (Object.keys(dedupMap).length || siteSlug) {
    startInject.push(`<script>${safeScript(buildAssetInterceptorScript(dedupMap, siteSlug))}<\/script>`);
  }
  if (prependCss) startInject.push(`<style>${prependCss}</style>`);
  if (/<head[^>]*>/i.test(out)) out = out.replace(/<head([^>]*)>/i, `<head$1>${startInject.join("")}`);
  else out = `${startInject.join("")}${out}`;

  const headInject = [];
  if (extraCss) headInject.push(`<style>${extraCss}</style>`);
  if (stripNextHydration) {
    headInject.push(`<style>[style*="opacity:0"],[style*="opacity: 0"],.opacity-0{opacity:1!important;transform:none!important}</style>`);
    headInject.push(`<script>document.addEventListener("DOMContentLoaded",()=>{document.querySelectorAll('div[hidden][id^="S:"]').forEach(s=>{const id=s.id.slice(2);const b=document.getElementById("B:"+id);if(b&&b.parentNode){const p=b.parentNode;while(b.nextSibling&&!(b.nextSibling.nodeType===8&&b.nextSibling.data==="/$"))p.removeChild(b.nextSibling);while(s.firstChild)p.insertBefore(s.firstChild,b);b.remove();s.remove();}});});document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href]");if(a&&!a.getAttribute("href").startsWith("#"))e.preventDefault();});<\/script>`);
  }
  if (headInject.length) {
    if (/<\/head>/i.test(out)) out = out.replace(/<\/head>/i, `${headInject.join("")}</head>`);
    else out = `${headInject.join("")}${out}`;
  }
  return out;
}

function buildWeatherlyOfflineShim(duskDataUri) {
  const now = new Date();
  const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const pad = (n) => String(n).padStart(2, "0");
  const fmtD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hourlyTime = [];
  const hourlyTemp = [];
  const hourlyApp = [];
  const hourlyPop = [];
  const hourlyCode = [];
  const hourlyDay = [];
  const hourlyWind = [];
  const hourlyHum = [];
  for (let h = 0; h < 72; h++) {
    const dt = new Date(baseDate.getTime() + h * 3600000);
    const hr = dt.getHours();
    const t = +(20.5 + 5.2 * Math.sin(((hr - 8) / 24) * Math.PI * 2)).toFixed(1);
    hourlyTime.push(`${fmtD(dt)}T${pad(hr)}:00`);
    hourlyTemp.push(t);
    hourlyApp.push(+(t - 0.6).toFixed(1));
    hourlyPop.push(hr >= 15 && hr <= 19 ? 15 : 5);
    hourlyCode.push(hr >= 12 && hr <= 17 ? 1 : 2);
    hourlyDay.push(hr >= 6 && hr < 20 ? 1 : 0);
    hourlyWind.push(+(14 + 4 * Math.sin(h * 0.4)).toFixed(1));
    hourlyHum.push(Math.round(62 - 12 * Math.sin(((hr - 8) / 24) * Math.PI * 2)));
  }
  const dailyTime = [];
  const dailyCode = [1, 2, 0, 1, 3, 61, 2, 0];
  const dailyMax = [26.2, 25.4, 27.1, 26.8, 24.3, 22.9, 25.0, 26.5];
  const dailyMin = [17.4, 16.9, 17.8, 18.1, 16.4, 15.8, 16.6, 17.2];
  const dailyRise = [];
  const dailySet = [];
  const dailyUv = [7.4, 6.8, 8.1, 7.6, 5.9, 4.8, 7.0, 7.9];
  const dailyPop = [10, 15, 5, 10, 30, 65, 20, 5];
  const dailyWind = [19.4, 17.2, 15.6, 21.0, 24.2, 26.8, 18.1, 16.4];
  for (let d = 0; d < 8; d++) {
    const dt = new Date(baseDate.getTime() + d * 86400000);
    const ds = fmtD(dt);
    dailyTime.push(ds);
    dailyRise.push(`${ds}T06:42`);
    dailySet.push(`${ds}T19:38`);
  }
  const forecast = {
    latitude: 33.5731, longitude: -7.5898, timezone: "Africa/Casablanca", utc_offset_seconds: 3600,
    current: {
      time: `${fmtD(now)}T${pad(now.getHours())}:00`,
      temperature_2m: 24.6, relative_humidity_2m: 58, apparent_temperature: 24.1,
      is_day: 1, precipitation: 0, weather_code: 1, surface_pressure: 1016.4, cloud_cover: 18,
      wind_speed_10m: 16.8, wind_direction_10m: 315, wind_gusts_10m: 24.5
    },
    hourly: {
      time: hourlyTime, temperature_2m: hourlyTemp, apparent_temperature: hourlyApp,
      precipitation_probability: hourlyPop, weather_code: hourlyCode, is_day: hourlyDay,
      wind_speed_10m: hourlyWind, relative_humidity_2m: hourlyHum
    },
    daily: {
      time: dailyTime, weather_code: dailyCode, temperature_2m_max: dailyMax, temperature_2m_min: dailyMin,
      sunrise: dailyRise, sunset: dailySet, uv_index_max: dailyUv,
      precipitation_probability_max: dailyPop, wind_speed_10m_max: dailyWind
    }
  };
  const geoResults = [
    { id: 1, name: "Casablanca", country: "Morocco", admin1: "Casablanca-Settat", latitude: 33.5731, longitude: -7.5898, country_code: "MA" },
    { id: 2, name: "Rabat", country: "Morocco", admin1: "Rabat-Sale-Kenitra", latitude: 34.0209, longitude: -6.8416, country_code: "MA" },
    { id: 3, name: "Baghdad", country: "Iraq", admin1: "Baghdad", latitude: 33.3152, longitude: 44.3661, country_code: "IQ" },
    { id: 4, name: "Dubai", country: "UAE", admin1: "Dubai", latitude: 25.2048, longitude: 55.2708, country_code: "AE" },
    { id: 5, name: "London", country: "United Kingdom", admin1: "England", latitude: 51.5072, longitude: -0.1276, country_code: "GB" },
    { id: 6, name: "Tokyo", country: "Japan", admin1: "Tokyo", latitude: 35.6762, longitude: 139.6503, country_code: "JP" }
  ];
  return `${SANDBOX_STORAGE_SHIM}(()=>{const F=${JSON.stringify(forecast)};const G=${JSON.stringify(geoResults)};const OW={visibility:10000,clouds:{all:18},main:{temp:24.6,feels_like:24.1,humidity:58,pressure:1016},wind:{speed:4.7,deg:315,gust:6.8},weather:[{id:801,main:"Clouds",description:"few clouds",icon:"02d"}],name:"Casablanca",sys:{country:"MA"}};const mk=o=>Promise.resolve(new Response(JSON.stringify(o),{status:200,headers:{"content-type":"application/json"}}));window.fetch=function(u){const s=String(u||"");if(s.includes("geocoding-api.open-meteo.com")){const q=(s.match(/name=([^&]+)/)||[])[1]||"";const ql=decodeURIComponent(q).toLowerCase();return mk({results:G.filter(c=>c.name.toLowerCase().includes(ql)||c.country.toLowerCase().includes(ql))});}if(s.includes("api.open-meteo.com"))return mk(F);if(s.includes("api.openweathermap.org/data/2.5/weather"))return mk(OW);if(s.includes("api.openweathermap.org/geo"))return mk([{name:"Casablanca",country:"MA",state:"Casablanca-Settat"}]);if(s.includes("nominatim"))return mk({address:{city:"Casablanca",country:"Morocco",country_code:"ma"}});return mk({});};${duskDataUri ? `const D=${JSON.stringify(duskDataUri)};const fixBg=()=>{document.querySelectorAll("img").forEach(i=>{if((i.getAttribute("src")||"").includes("casablanca_dusk"))i.src=D;});};new MutationObserver(fixBg).observe(document.documentElement,{subtree:true,childList:true,attributes:true});` : ""}})();`;
}

export function buildShowcasePreview(td, files, siteSlug, requestedFile = null) {
  const sc = (td.showcaseSites || []).find((x) => x.id === `showcase/${siteSlug}`);
  if (!sc) return null;

  const siteDirAbs = path.join(PLUGIN_ROOT, "showcase", "sites", siteSlug);
  const rootIndexKey = `templates/showcase/sites/${siteSlug}/index.html`;
  const priorityPage = (p) => {
    if (siteSlug === "zenith-saas" && /\/dashboard\/index\.html$/i.test(p.path)) return 0;
    if (p.path === rootIndexKey) return siteSlug === "zenith-saas" ? 1 : 0;
    if (/\/(?:dashboard|analytics|crm|ecommerce)\/index\.html$/i.test(p.path)) return 2;
    if (/\/(?:404|500)\//i.test(p.path)) return 9;
    return 5;
  };
  const sortedPages = [...(sc.pages || [])].sort((a, b) => priorityPage(a) - priorityPage(b) || a.path.localeCompare(b.path));
  const chosenFile = (requestedFile && files[requestedFile]) ? requestedFile : (sortedPages[0]?.path || rootIndexKey);
  const rawHtml = files[chosenFile] || "";
  if (!rawHtml) return null;

  if (siteSlug === "weatherly-glass") {
    const iifePath = path.join(PLUGIN_ROOT, "vault-sources", "previews", "weatherly-glass.iife.js");
    const cssPath = path.join(siteDirAbs, "assets", "index-DtJZ0jAR.css");
    const duskPath = path.join(siteDirAbs, "casablanca_dusk.webp");
    if (fs.existsSync(iifePath) && fs.existsSync(cssPath)) {
      const css = fs.readFileSync(cssPath, "utf8");
      const duskUri = readDataUri(duskPath, 160000);
      let js = fs.readFileSync(iifePath, "utf8");
      if (duskUri) js = js.replace(/\.?\/casablanca_dusk\.webp/g, duskUri);
      const shim = buildWeatherlyOfflineShim(duskUri);
      const fixCss = `#current-weather-hero-card .lg\\:flex-row{flex-direction:column!important;align-items:stretch!important;gap:14px!important}#current-weather-hero-card .lg\\:border-l{border-left:0!important;padding-left:0!important;border-top:1px solid rgba(128,128,128,.16)!important;padding-top:12px!important;width:100%!important}#current-weather-hero-card .grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:10px 16px!important;width:100%!important}#current-weather-hero-card .grid>div{min-width:0!important;flex-wrap:wrap!important;gap:4px 8px!important}`;
      const srcdoc = `<!doctype html><html lang="en" class="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}\n${fixCss}</style><script>${safeScript(shim)}<\/script></head><body><div id="root"></div><script>${safeScript(js)}<\/script></body></html>`;
      return {
        id: sc.id, name: sc.name, pages: sortedPages, file: chosenFile,
        isHtml: true, canSandbox: true, srcdoc, content: rawHtml.slice(0, 36000)
      };
    }
  }

  const pageDiskAbs = path.join(PLUGIN_ROOT, chosenFile.replace(/^templates\//, ""));
  const pageDirAbs = fs.existsSync(pageDiskAbs) ? path.dirname(pageDiskAbs) : siteDirAbs;
  const isNext = siteSlug === "zenith-saas";
  const assetMap = isNext ? {} : collectSiteAssetMap(siteDirAbs, siteSlug, 940000);
  const inlined = inlineHtmlLocalAssets(rawHtml, pageDirAbs, {
    siteSlug,
    stripNextHydration: isNext,
    maxImgBudget: isNext ? 120000 : 620000,
    assetMap
  });
  return {
    id: sc.id, name: sc.name, pages: sortedPages, file: chosenFile,
    isHtml: true, canSandbox: true, srcdoc: inlined, content: rawHtml.slice(0, 36000)
  };
}

export function buildEffectPreview(td, files, id) {
  const ef = (td.effects || []).find((x) => x.id === id);
  if (!ef) return null;
  const fxJs = files["templates/effects/fx.js"] || "";
  const efJs = files[`templates/effects/${ef.id}/effect.js`] || "";
  if (!fxJs || !efJs) {
    return { id: ef.id, name: ef.name, isFx: false, canSandbox: false, srcdoc: null, meta: ef, content: JSON.stringify(ef, null, 2) };
  }
  const prefersLight = ef.palettes?.includes("light") && !ef.palettes?.includes("dark");
  const defaultKey = prefersLight ? "sand" : "night";
  const palettes = {
    night: { bg: "#090c14", surface: "#121725", ink: "#eef2ff", muted: "#94a3b8", accent: "#38bdf8", accent2: "#10b981", accentInk: "#04131c" },
    sand: { bg: "#ede7db", surface: "#f6f2ea", ink: "#1f1e1a", muted: "#666258", accent: "#c2410c", accent2: "#2563eb", accentInk: "#ffffff" },
    cobalt: { bg: "#0b2568", surface: "#103182", ink: "#f8fafc", muted: "#bfdbfe", accent: "#facc15", accent2: "#38bdf8", accentInk: "#0b1426" },
    paper: { bg: "#ffffff", surface: "#f4f4f5", ink: "#111827", muted: "#6b7280", accent: "#2563eb", accent2: "#0d9488", accentInk: "#ffffff" }
  };
  const runtimeBody = stripEsModuleSyntax(fxJs, "__fxDefault");
  const efBody = stripEsModuleSyntax(efJs, "__efMod");
  const script = `
const PALS=${JSON.stringify(palettes)};
let curKey=${JSON.stringify(defaultKey)};
let curSeed=7;
const __fxNS=(()=>{${runtimeBody}\nreturn {__fxDefault,shader,color,grainCSS,paletteKind,rng,config,mount,register,normalizePalette,resolveParams,compose};})();
const {shader,color,grainCSS,paletteKind,rng,config}=__fxNS;
const efMod=(()=>{${efBody}\nreturn __efMod;})();
const stage=document.getElementById("stage");
let ctrl=null;
async function run(){
  const p=PALS[curKey];
  document.body.style.background=p.bg;
  document.body.style.color=p.ink;
  stage.style.background=p.bg;
  document.querySelectorAll("[data-pal]").forEach(b=>b.classList.toggle("on",b.dataset.pal===curKey));
  try{
    if(ctrl&&ctrl.destroy)ctrl.destroy();
    ctrl=await __fxNS.mount(stage,efMod,{palette:p,seed:curSeed});
  }catch(e){
    stage.innerHTML='<pre style="color:#f87171;padding:16px;font:12px monospace;white-space:pre-wrap">'+String(e&&e.stack||e)+'</pre>';
  }
}
document.getElementById("bar").addEventListener("click",e=>{
  const b=e.target.closest("button");
  if(!b)return;
  if(b.dataset.pal){curKey=b.dataset.pal;run();}
  if(b.dataset.reseed){curSeed=(curSeed*31+17)%9973;run();}
});
requestAnimationFrame(()=>requestAnimationFrame(run));
`;
  const srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;padding:0;width:100%;height:100vh;overflow:hidden;font-family:system-ui,sans-serif}#stage{position:relative;width:100%;height:100vh;overflow:hidden}#bar{position:fixed;right:12px;bottom:12px;z-index:20;display:flex;gap:4px;padding:4px;border-radius:9px;background:rgba(12,14,20,.72);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(8px)}#bar button{border:0;background:transparent;color:#e5e7eb;font:500 11px/1 system-ui,sans-serif;padding:5px 8px;border-radius:6px;cursor:pointer}#bar button.on{background:#f8fafc;color:#090b10}</style></head><body><div id="stage"></div><div id="bar"><button type="button" data-pal="night">Night</button><button type="button" data-pal="sand">Sand</button><button type="button" data-pal="cobalt">Cobalt</button><button type="button" data-pal="paper">Paper</button><button type="button" data-reseed="1">Seed</button></div><script>${safeScript(script)}<\/script></body></html>`;
  return { id: ef.id, name: ef.name, isFx: true, canSandbox: true, srcdoc, meta: ef, content: efJs.slice(0, 32000) };
}

export function buildDiagramPreview(td, files, id) {
  const dg = (td.diagramPresets || []).find((x) => x.id === id);
  if (!dg) return null;
  const svgF = dg.files?.find((f) => f.endsWith(".svg"));
  if (svgF && files[svgF]) {
    return { id, name: dg.name, isSvg: true, file: svgF, svg: files[svgF].slice(0, 60000) };
  }
  const dgCss = files["templates/diagrams/diagram.css"] || "";
  const dgJs = files["templates/diagrams/diagram.js"] || "";
  const preset = dg.preset || dg;
  const iconMap = {};
  const needed = new Set();
  const scanObj = (obj) => {
    if (!obj || typeof obj !== "object") return;
    if (typeof obj.icon === "string") needed.add(obj.icon);
    for (const v of Object.values(obj)) {
      if (Array.isArray(v)) v.forEach(scanObj);
      else if (v && typeof v === "object") scanObj(v);
    }
  };
  scanObj(preset);
  for (const name of needed) {
    const clean = name.replace(/^(?:ui|logos|file|si):/, "");
    for (const cand of [
      `templates/dt-icons/demo/${clean}.svg`,
      `templates/dt-icons/demo/ui-${clean}.svg`,
      `templates/dt-icons/${clean}.svg`
    ]) {
      if (files[cand]) iconMap[path.basename(cand)] = files[cand];
    }
  }
  const hasEngine = Boolean(dgCss && dgJs);
  let srcdoc = null;
  if (hasEngine) {
    const script = `
const ICONS=${JSON.stringify(iconMap)};
window.fetch=function(u){const f=String(u||"").split("/").pop();if(ICONS[f])return Promise.resolve(new Response(ICONS[f],{status:200,headers:{"content-type":"image/svg+xml"}}));return Promise.resolve(new Response("",{status:404}));};
${stripEsModuleSyntax(dgJs, "__dgApi")}
const el=document.getElementById("dgStage");
requestAnimationFrame(()=>{try{window.TPDiagram.mount(el,${JSON.stringify(preset)},{iconBase:"./"});}catch(e){el.textContent=String(e);}});
`;
    srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>:root{--bg:#f8f8f6;--card:#ffffff;--ink:#0f0f0e;--muted:#686863;--accent:#2563eb;--accent-ink:#ffffff;--frag:#ffffff;--ground-bg:#ebeae6;--ground-accent:#dcd9d0;--font-text:system-ui,sans-serif;--font-mono:ui-monospace,monospace}html,body{margin:0;padding:16px;background:var(--bg);color:var(--ink);font-family:var(--font-text);min-height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:center}#dgStage{width:100%;max-width:760px;min-height:310px}${dgCss}</style></head><body><div id="dgStage" class="dg"></div><script>${safeScript(script)}<\/script></body></html>`;
  }
  return {
    id, name: dg.name, isPresetDiagram: true, preset,
    canSandbox: Boolean(srcdoc), srcdoc,
    content: JSON.stringify(preset, null, 2).slice(0, 32000)
  };
}

export function buildObject3dPreview(td, files, id) {
  const ob = (td.objects3d || []).find((x) => x.id === id);
  if (!ob) return null;
  const slug = ob.id.replace(/^obj\//, "");
  const objJsKey = `templates/objects3d/${slug}/object.js`;
  const metaKey = `templates/objects3d/${slug}/meta.json`;
  const demoKey = `templates/objects3d/${slug}/demo.html`;
  const objJs = files[objJsKey] || "";
  const demoHtml = files[demoKey] || "";
  const isPrintCore = demoHtml.includes("_print-core") && Boolean(objJs);
  const metaJson = files[metaKey] ? files[metaKey] : "{}";

  if (isPrintCore) {
    const p3d = files["templates/objects3d/_print-core/print3d.js"] || "";
    const pDemoJs = files["templates/objects3d/_print-core/demo.js"] || "";
    const pDemoCss = files["templates/objects3d/_print-core/demo.css"] || "";
    if (p3d && pDemoJs) {
      const script = `
const __META=${metaJson};
window.fetch=function(){return Promise.resolve(new Response(JSON.stringify(__META),{status:200,headers:{"content-type":"application/json"}}));};
const __P3=(()=>{${stripEsModuleSyntax(p3d, "__defPrint")}\nreturn {definePrint,EFFECTS,glslProblems,FB,RENDER_REF,mixColor,paintColor,readPalette,normalizePalette,isDarkPaper,groundPalette,COMMON_PARAMS,config,liveContexts,poolInfo};})();
const {definePrint,EFFECTS,glslProblems,FB,RENDER_REF,mixColor,paintColor,readPalette,normalizePalette,isDarkPaper,groundPalette,COMMON_PARAMS,config}=__P3;
const __OBJ=(()=>{${stripEsModuleSyntax(objJs, "__oDef")}\nreturn __oDef;})();
${stripEsModuleSyntax(pDemoJs, "__demoDef")}
requestAnimationFrame(()=>{try{demo(__OBJ,"https://local.invalid/");}catch(e){document.body.innerHTML='<pre style="color:#f87171;padding:16px">'+String(e)+'</pre>';}});
`;
      const srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;width:100%;height:100vh;overflow:hidden;font-family:system-ui,sans-serif}${pDemoCss}</style></head><body><script>${safeScript(script)}<\/script></body></html>`;
      return {
        id: ob.id, name: ob.name, files: ob.files || [], file: objJsKey,
        isFx: true, canSandbox: true, srcdoc, content: objJs.slice(0, 32000)
      };
    }
  }
  const f0 = ob.files?.[0];
  return { id: ob.id, name: ob.name, files: ob.files || [], file: f0, content: f0 ? (files[f0] || "").slice(0, 32000) : "" };
}

export function collectUiIconAssetMap() {
  const dir = path.join(PLUGIN_ROOT, "skills", "design-taste-frontend", "assets", "ui", "icons");
  const map = {};
  if (!fs.existsSync(dir)) return map;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".svg")) continue;
    const uri = readDataUri(path.join(dir, f), 40000);
    if (!uri) continue;
    map[`icons/${f}`] = uri;
    map[`assets/ui/icons/${f}`] = uri;
    map[f] = uri;
  }
  return map;
}

export function buildMotionDemoPreview(td, files, id) {
  const md = (td.motionDemos || []).find((x) => x.id === id);
  if (!md) return null;
  if (id === "kit/motion-demo") {
    const html = files["templates/motion/demo.html"] || "";
    const inlined = inlineHtmlLocalAssets(html, path.join(PLUGIN_ROOT, "skills", "design-taste-frontend", "assets", "motion"), { maxImgBudget: 360000 });
    return {
      id: md.id, name: md.name, file: md.file, files: md.files,
      isFx: true, canSandbox: true, srcdoc: inlined, content: html.slice(0, 36000)
    };
  }
  if (id === "kit/algorithmic-art-viewer") {
    const html = files[md.file] || "";
    return {
      id: md.id, name: md.name, file: md.file, files: md.files,
      isFx: false, canSandbox: false, content: html.slice(0, 42000)
    };
  }
  return { id: md.id, name: md.name, file: md.file, files: md.files, content: (files[md.file] || "").slice(0, 36000) };
}

export function buildInlinedTemplateHtml(html, diskBaseDirRel, extraCss = "", extraJs = "", assetMap = null, prependCss = "") {
  const baseAbs = path.resolve(PLUGIN_ROOT, diskBaseDirRel);
  const inlined = inlineHtmlLocalAssets(html, baseAbs, { prependCss, extraCss, maxImgBudget: 2200000, assetMap });
  if (!extraJs) return inlined;
  return /<\/body>/i.test(inlined)
    ? inlined.replace(/<\/body>/i, `<script>${safeScript(extraJs)}<\/script></body>`)
    : `${inlined}<script>${safeScript(extraJs)}<\/script>`;
}
