<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Antigravity Plugins Suite Logo" />
</p>

<h1 align="center">Antigravity Plugins Suite</h1>

<p align="center">
  <strong>حزمة إضافات متكاملة لمنصة Google Antigravity</strong><br>
  10 إضافات إنتاجية رسمية &bull; 353 أداة MCP برمجية &bull; 72 مهارة معزولة وموثّقة &bull; 294 قاعدة فحص ثابت
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-Antigravity%202.0%2B-blue?style=flat-square" alt="Antigravity 2.0+" />
  <img src="https://img.shields.io/badge/Plugins-10%20Active-emerald?style=flat-square" alt="10 Plugins" />
  <img src="https://img.shields.io/badge/Skills-72%20Verified-purple?style=flat-square" alt="72 Skills" />
  <img src="https://img.shields.io/badge/SVG%20%26%20UI-Built--in%20Linters-orange?style=flat-square" alt="Built-in Linters" />
  <img src="https://img.shields.io/badge/OS-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey?style=flat-square" alt="Cross Platform" />
</p>

---

## 0. التثبيت التلقائي عبر الذكاء الاصطناعي (Copy-Paste AI Install Prompts)

انسخ أحد البرومبتات التالية وأرسله مباشرة إلى **Google Antigravity** (أو أي وكيل ذكاء اصطناعي يمتلك صلاحية تشغيل الأوامر) ليتولّى تنزيل الحزمة وتثبيتها والتحقق منها بالكامل نيابةً عنك على **Windows** أو **Linux** أو **macOS**.

### الخيار أ — تثبيت الحزمة الكاملة (جميع الـ 10 بلوقنات تلقائياً)

```text
قم بتثبيت حزمة إضافات Antigravity Plugins Suite كاملةً من المستودع الرسمي:
https://github.com/FLEX-GHOST/antigravity-plugins.git

نفّذ الخطوات التالية بالترتيب وبدقة دون اختصار:
1. تحقّق من نظام التشغيل الحالي والأدوات المطلوبة (`git`, `node`, `npm`، و`uvx` على Linux/macOS أو إن وُجد على Windows). إذا كانت أداة أساسية مفقودة فأخبرني بوضوح قبل المتابعة.
2. إذا لم يكن المستودع موجوداً محلياً، استنسخه إلى مجلد نظيف (مثل `~/antigravity-plugins`) عبر `git clone https://github.com/FLEX-GHOST/antigravity-plugins.git`. وإذا كان موجوداً مسبقاً فحدّثه عبر `git pull origin main --rebase`.
3. اسألني سؤالاً مختصراً واحداً فقط: هل أريد إدخال مفاتيح API الاختيارية (`EXA_API_KEY`, `CONTEXT7_API_KEY`, `SNYK_TOKEN`) في `keys/keys.json` أم المتابعة بدون مفاتيح؟ (لا تطبع أي مفتاح في السجل ولا ترفعه إلى Git أبداً، وفعّل `git update-index --skip-worktree keys/keys.json`).
4. شغّل سكربت التثبيت الأصلي المناسب لنظامي من داخل مجلد المستودع:
   - على Windows (PowerShell): `.\install.ps1`
   - على Linux / macOS: `chmod +x install.sh && ./install.sh`
5. بعد انتهاء التثبيت، تحقّق عملياً وأعطني تقريراً مختصراً يثبت:
   - وجود مجلدات البلوقنات العشرة كاملة داخل `~/.gemini/config/plugins/` (`apple-design`, `context7`, `exa`, `frontend-taste`, `golang`, `rea`, `rust`, `serena`, `snyk`, `telegram-bot-api`).
   - وجود `68` مهارة داخل `~/.gemini/config/plugins/frontend-taste/skills/`.
   - نظافة المجلد العام `~/.gemini/config/skills/` (يجب أن يحتوي على `0` مهارات حرة غير معزولة).
   - صلاحية ملفات `mcp_config.json` المولّدة للبلوقنات التي تعتمد على MCP.
6. أخبرني عند الانتهاء بإعادة تحميل نافذة Antigravity عبر `Ctrl + R` لتفعيل الإضافات.
```

### الخيار ب — تثبيت بلوقن محدّد فقط (Selective Install)

استبدل `frontend-taste` بالبلوقن أو البلوقنات التي تريدها من القائمة:
`apple-design` | `frontend-taste` | `rust` | `golang` | `telegram-bot-api` | `rea` | `exa` | `context7` | `snyk` | `serena`

```text
أريد تثبيت البلوقن التالي فقط: [frontend-taste] (يمكنك كتابة أكثر من اسم مفصول بفاصلة)
من المستودع الرسمي: https://github.com/FLEX-GHOST/antigravity-plugins.git

نفّذ الآتي بدقة:
1. استنسخ المستودع إلى مجلد مؤقت أو محلي (`~/antigravity-plugins`) أو حدّثه إن كان موجوداً.
2. انسخ مجلد البلوقن المطلوب فقط من `plugins/<name>` كمرآة نظيفة إلى `~/.gemini/config/plugins/<name>` دون المساس ببقية الإضافات المثبّتة ودون نسخ أي ملف إلى `~/.gemini/config/skills/`.
3. إذا كان البلوقن المطلوب يعتمد على MCP (`apple-design`, `telegram-bot-api`, `context7`, `exa`, `rea`, `snyk`, `serena`)، فـ `apple-design` و`telegram-bot-api` يعملان محلياً بالكامل بدون أي حزم npm أو مفاتيح (فقط `mcp_config.json` يشير إلى `mcp/server.mjs`)، أما الباقي فثبّت حزمة التشغيل الخاصة به وولّد له `mcp_config.json` بمسارات جهازي الفعلية؛ أما البلوقنات المستقلة (`frontend-taste`, `rust`, `golang`) فلا تحتاج أي حزم npm أو مفاتيح API.
4. تحقّق عملياً من وجود `plugin.json` و`rules/AGENTS.md` ومجلد `skills/` داخل `~/.gemini/config/plugins/<name>` ثم اطلب مني إعادة تحميل Antigravity عبر `Ctrl + R`.
```

### الخيار ج — تحديث البلوقنات المثبّتة مع حماية المفاتيح (Instant AI Update)

```text
حدّث حزمة Antigravity Plugins Suite المثبّتة عندي من https://github.com/FLEX-GHOST/antigravity-plugins.git مع الحفاظ التام على مفاتيحي في `keys/keys.json` وملفات `mcp_config.json`:
1. حدّد مجلد المستودع المحلي (أو استنسخه إن لم يوجد) وتأكد من عدم مسح أو طباعة أي مفتاح سري.
2. شغّل سكربت التحديث المناسب لنظامي:
   - على Windows (PowerShell): `.\update.ps1`
   - على Linux / macOS: `chmod +x update.sh && ./update.sh`
3. تحقّق بعد التحديث من تطابق ملفات البلوقنات التسعة في `~/.gemini/config/plugins/` ومن عدد المهارات (`68` في `frontend-taste`) ثم أعطني ملخصاً بالتحديثات واطلب مني ضغط `Ctrl + R`.
```

---

## 1. المعمارية العامة للحزمة (Architecture Overview)

صُممت هذه الحزمة لتوفير بيئة عمل متكاملة ذات كفاءة عالية ومحمية بالكامل لبيئة **Google Antigravity**، مع الالتزام الصارم بمبدأين أساسيين:
1. **عزل النطاق العام (Global Scope Hygiene):** جميع المهارات والتوثيقات والقواعد البرمجية محتواة بالكامل داخل مجلد الملحق الخاص بها، مع الحفاظ على نظافة مجلد المهارات العام (`~/.gemini/config/skills/`).
2. **عزل المفاتيح والمسارات (Zero Hardcoding):** لا تحتوي ملفات الإضافات على أي مفاتيح API أو مسارات ثابتة خاصة بجهاز محدد، حيث يتم حقن المفاتيح والمسارات ديناميكياً أثناء التثبيت.

### جدول الملحقات المضمنة

| الملحق | الإصدار | محرك التشغيل | عدد المهارات | عدد الأدوات | نموذج المصادقة | الغرض الأساسي |
|---|---|---|---|---|---|---|
| **Apple Design & iOS/macOS 27 Full-OS** | `v9.6.0` | Offline MCP `2025-11-25` (`1.99 MB` 7-Shard Vault + 4-Plane Hybrid RRF) + Auditor | 8 | 15 | محلي بلا مفاتيح | منظومة هندسة عكسية وتصميم محلية شاملة (`3 ms` إقلاع) بـ `15` أداة MCP `2025-11-25` (`42` مورداً و`6` قوالب URI و`10` أوامر و`completion/complete`) من **`110` ثنائي ARM64e** على iOS/macOS `27.2.1` (**`2,186,037` دالة موثّقة REA** بما فيها `VectorKit` بـ `59,028` دالة): **`41` مرجعاً** (Liquid Glass + سلاسة ProMotion VRR + WebKit/Safari 120 Hz + منحنى UIKit Curve 7 وSwiftUI و`_UIFluidSlider` و`SpringBoardHome` بـ 40 كلاس + **تفكيك `Weather.app` و`WeatherMaps` و`MapKit` و`VectorKit` الكامل (`WeatherMapAnnotationManager` `ZoomLevelCategory` `<4/4..16/>=16` و`displayPriority 750/1000` و`GridLogic::defaultBackgroundColor` `#F9F5ED/#2B2D2F/#515151` و`LabelManager::setEmphasis`، `WeatherMapBackground` `#535559/#F4FAFF/#1260A0`، جدول `MapKit` لـ `CGBlendMode→VKBlendMode` وشيدر `VectorKit` `Textured::texture_blend_fragment`، جدول `BackgroundEffectViewStyle` بـ 5 وسوم: `ScaleView` `ultraThinMaterial 16pt` مقابل `ScrubberView` `UIGlassEffect 40pt` كبسولة كاملة، زر `xmark` الدائري `44pt` وترتيب `overlayMenu→currentLocation`، `OverlayRenderSettings` v1/v2 `hardLight @ 0.75`/`overlay @ 0.88`/`plusLighter @ 0.90`/`aboveOverlay`، `MKMapView(Weather)` `101/102`، شيدرات `WeatherMapsMetalLib` الـ 11/11، خريطة حرارة `-40..+55°C`، مقياس Beaufort للرياح، محاكي جسيمات الرياح، مستويات التكبير الذكي الـ 11) + معمارية `Weather.app` "Parasol" و`WeatherAppSupport` و`MapKit` Liquid Glass** + الجزيرة الديناميكية + الاستوديو + التشغيل الصوتي + الملاحظات وPencilKit + Wallet Foil + Apple Intelligence/Siri + Lift Subject/Rings/State of Mind + PiP/Maps 3D + macOS Dock Genie/SkyLight + UIKeyboard + SwiftUI Charts 3D + RealityKit/CoreRE 3DGS + وجوه ساعة watchOS/OLED APL)، **`5,986` كلاس ObjC (`106,173` دالة و`40,680` ivar)**، **`4,426` بنية Swift5**، **`543` وصفة ثنائية**، **`4,100` شيدر AIR 2.9 (`79` `.metallib` + `197` `.ll` كامل)**، `96` ملف ARM64e، `387` ملفاً افتراضياً، `10,398` SF Symbols، `838` لوناً (`44` فهرساً / 5 أنظمة)، حاسبة `compute_apple_math` بـ **`14` وضعاً** (`45` زنبركاً)، مولّد `export_apple_tokens`، ومدقق `apple_audit.py` (`30` قاعدة) |
| **Frontend Taste** | `v5.3.0` | Offline MCP `2025-11-25` (`2.79 MB` 6-Shard Brotli-11 Vault + 4-Plane Hybrid RRF) + Auditors | 24 | 15 | محلي بلا مفاتيح | منظومة هندسة الواجهات والتصميم المحلية الشاملة (`3 ms` إقلاع، `15` أداة MCP، `32` مورداً + `5` قوالب URI، `10` أوامر، `completion/complete`): **`31` موضوعاً**، **`440` مرجعاً (`3,313` مقطعاً) و`623` ملفاً افتراضياً** (شامل معمارية `Corbel` بـ 4 لوحات ولوحات المبيعات + معمارية مجسّمات الجزيئات `3D WebGL` الصافية بلا مكتبات)، **`677` ثيم نهاري/ليلي ونظام ألوان شركات موثّق عبر `24` تصنيفاً (`modern`, `minimal`, `dark`, `light`, `glass`, `brutalist`, `cyberpunk`, `gradient`, `warm`, `pastel` إلخ) + `64` لوحة تحريرية + `194` لوحة منتج (`935` نظام لوني)**، **`1,576` أيقونة SVG مضمّنة (`36,684` فهرساً)**، **`1,934` خط Google**، **`1,432` شعاراً مصنّفاً**، `23` إطار عمل (`1,346` قاعدة)، `25` وصفة إنتاجية، `25` سجل تراخيص، حاسبة `compute_frontend_math` بـ **`10` أوضاع**، مولّد `export_frontend_tokens`، مدقّق `audit_frontend_ui` (`46` قاعدة) و`ui_review.py` (`42` قاعدة)، ومدقّق `audit_frontend_svg` (`18` قاعدة) |
| **REA** | `v7.0.0` | Node.js / REA Core | 5 | 274 | بيئة محلية | الهندسة العكسية الشاملة (Ghidra/IDA MCP/Kuna/Frida/Firmware/YARA/Web) |
| **Exa Search** | `v3.5.1` | Node.js / Exa MCP | 5 | 3 | API Key | البحث الدلالي الذكي واستخراج المحتوى ووكيل البحث العميق |
| **Snyk Security** | `v2.1.0` *(CLI `1.1309.1`)* | Node.js / Snyk CLI | 1 | 14 | Token | فحص الثغرات (SAST/SCA/SBOM/AIBOM/IaC/Containers/Secrets) |
| **Serena** | `v2.1.0` | UVX / LSP Server | 1 | 30 | بيئة محلية | التنقل الدلالي في الكود وإعادة الهيكلة (GPL-3.0-or-later) |
| **Context7** | `v4.9.7` | Node.js / Context7 | 1 | 2 | API Key / حر | جلب التوثيقات البرمجية المحدثة مع دعم معامل `version` |
| **Telegram Bot API** | `v20.0.0` | Offline MCP `2025-11-25` (6-Shard Brotli-11 Vault + 4-Plane Hybrid RRF) + Auditor | 11 | 15 | محلي بلا مفاتيح | منظومة **Telegram Bot API** الشاملة (`7.x–10.5`, نوفمبر 2026): معمارية **FSM والترقيم ومواضيع المنتديات والوسائط المدفوعة** + **حماية المجموعات ومضاد التفليش والوضع الليلي وفخاخ الإشراف (`until_date`/`only_if_banned`/`deleteMessages 100`)** + **تصنيف أخطاء `400/401/403/409/429` والنشر بلا توقف بـ `SIGTERM`** + **مصانع البوتات والعزل رباعي الطبقات للاشتراكات والتنبيهات وتنظيف البوتات الخاملة لـ 10 أيام** + **Serverless (`tgcloud`)** + **MTProto Layer `233`** + **OIDC/Gateway** (`2 ms` إقلاع، `15` أداة MCP، `68` مورداً، `16` أمراً): **`194`** دالة و**`426`** نوعاً و**`34`** جدول Mini Apps و**`29`** إصدار Changelog + **`67`** مرجعاً (`57` هندسي + `10` رسمي) + **`59`** وصفة (`14` فئة) + **`18`** جدول مواصفات + مدقق `validate_telegram_payload` بـ **`16`** وضعاً + مدقق **`tg_audit.py` (`130` قاعدة)** |
| **Rust Production Suite** | `v5.6.0` | Native Directive + CLI Auditors | 9 | — | بدون مفاتيح | هندسة Rust الإنتاجية (Edition 2024 / **1.85–1.101.0**، ديسمبر 2026): 34 دليلاً (شامل معمارية خوادم Multi-Tenant Hyperscale والـ Telemetry الحي الخالي من القفل وأخذ عينات `/proc`) + مدقق `rust_audit.py` (74 قاعدة) + مولّد `multi-tenant-daemon` و`realtime-telemetry` + `SyncView`/`#[optimize]`/`trim-paths` + Tokio `1.55.0` + Axum `0.8.9` + Reqwest `0.13.5` + Rustls `0.23.49` PQ + Landlock ABI `1–12` + SQLite `3.55.0` + `jemalloc 5.4`/`jemalloc_pprof 0.10` + OTel `0.33.1`↔`0.34.0` |
| **Go Production Suite** | `v4.0.0` | Native Directive + CLI Auditors | 8 | — | بدون مفاتيح | هندسة Go الإنتاجية (Go 1.24–1.27+): 32 دليلاً + مدقق `go_audit.py` (55 قاعدة) + `go-landlock`/`systemd`/PQ TLS + Kafka (`franz-go`)/JetStream/Expand-Contract DDL + حارس Profiling التلقائي و`pprof` Go 1.27 + Modular Monolith + `synctest`/`testcontainers` |

---

## 2. تفصيل الملحقات (Plugins Breakdown)

### 1. Frontend Taste & UI/UX Suite (`v3.6.0`)
الحزمة الشاملة لهندسة المواقع، الشعارات والمخططات المتجهية (SVG)، الفن التوليدي، 3D/WebGL، الحركة، فحص الجودة الثابت (بدون Playwright أو متصفحات خلفية بطيئة)، والمعمارية النظيفة. تضم **68 مهارة معزولة ومحدّثة** من مستودعاتها الرسمية ومن حزمة `21st.dev` الرسمية (`MIT`, موثّقة بـ SHA-256) ومنهجية **القضاء الكامل على طيف الـ AI (`Zero-AI-Aura`)** وميزانية **أداء `60/120fps` في Chromium** المدعومة ببحث Exa مع أدوات فحص وتصدير وبحث محلية فورية (`theme_vault.py` لـ **47 ثيم OKLCH** + 11 مكتبة أيقونات + 122 خطًا، **`ui_review.py`** بـ **27 قاعدة** مراجعة واجهات ومكافحة طيف الـ AI وأداء المتصفح مع `--fix`، `svg-lint.mjs`، `icon_lint.py`، `svg_cli.py`، `svg_audit.py`، `search.py` لـ 40 ملف بيانات، وسكربتات `impeccable` و`tasteskill 2.5.1`)، موزّعة على 7 محاور تقنية:

* **الذوق البصري ومكافحة AI Slop (10 مهارات):**  
  `design-taste-frontend` (`v2.5.1`), `design-vault-21st` (`v2.5.0`: منهجية Zero-AI-Aura + ميزانية أداء `60/120fps` المحدّثة بـ 12 قاعدة Chromium + معماريات Dual-WebGL Checkout والمجلدات الزجاجية SVG/fBm وسكة الملابس ثلاثية الزوايا بـ 60fps بلا تقطيع + مكتبة الكتب 3D وعلبة الأقلام + ويدجتات Liquid Glass + 47 ثيم OKLCH + 9 مهارات `21st.dev` MIT رسمية + `ui_review.py` 27 قاعدة + 17,579 أيقونة), `impeccable` (`v4.13.1`), `high-end-visual-design`, `frontend-design`, `apple-design`, `emil-design-eng`, `visual-design-foundations`, `theme-factory`, `unslop`.
* **الحركة والفيزياء وGSAP و3D/WebGL (14 مهارة):**  
  `animate`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `animation-vocabulary`, `animation-performance`, `choreograph`, `gestures`, `ask-sonner`, `gsap-core`, `gsap-react`, `gsap-scrolltrigger`, `gsap-plugins`, `threejs-webgl` (تدمج 13 دليلاً لـ Three.js / R3F / GLSL).
* **الـ SVG والمخططات والهوية والفن التوليدي (12 مهارة):**  
  `logo-design`, `svg-logo-designer`, `svg-icon-generator` (Lucide 24×24 + SVGO + `icon_lint.py`), `svg-precision-skill`, `svg-diagram` (مدقق `svg-lint.mjs` بـ 12 فحصاً), `svg-animations`, `thesvg`, `brandkit`, `brand-guidelines`, `banner-design`, `canvas-design` (مع الخطوط المضمّنة), `algorithmic-art`.
* **React 19 وVercel وCSS 2026 والوسائط وRTL العربي (5 مهارات):**  
  `vercel-react-best-practices`, `vercel-react-view-transitions`, `vercel-optimize`, `composition-patterns`, `modern-css-and-media` (Baseline 2024–2026 + AVIF/WebP + Favicon + W3C Arabic RTL).
* **أنظمة الواجهات وبناء التطبيقات (8 مهارات):**  
  `ui-ux-pro-max` (40 قاعدة بيانات + `search.py`), `frontend-ui-engineering`, `shadcn`, `tailwind-design-system`, `pick-ui-library`, `prototype`, `web-artifacts-builder`, `design-mobile-apps`.
* **الأداء وإمكانية الوصول والـ SEO وفحص الكود (9 مهارات):**  
  `core-web-vitals`, `performance`, `fix-layout-shift`, `accessibility`, `seo`, `best-practices`, `web-quality-audit`, `web-design-guidelines`, `break-ui`.
* **حوكمة الأكواد والمعمارية الموديلار (10 مهارات):**  
  `anti-sycophancy`, `deslop`, `verification-before-completion`, `simplify`, `grill-me`, `executing-plans`, `improve-codebase-architecture`, `guarding-architecture`, `architecture-patterns`, `api-and-interface-design`.

* **موقع العرض التطبيقي المضمّن (`plugins/frontend-taste/showcase/`):** نموذج **KOVA Studio** حي متكامل يضم Hero WebGL بـ 6 أوضاع و47 ثيم OKLCH ومجموعة Liquid Glass (تقويم، ساعة، طقس حي، مشغّل صوت بمقياس صوت مرن ومكبر QuickLook) ومكتبة دوستويفسكي 3D مع كتاب تقليب ثلاثي الأبعاد وعلبة الأقلام والمجلدات الزجاجية `SVG/fBm` وسكة الملابس ثلاثية الزوايا وبوابة الدفع السائلة Dual-WebGL & Wallet Stack، ويُشغَّل محلياً عبر `python -m http.server 4173 --directory plugins/frontend-taste/showcase`.

### 2. REA — Reverse Engineer Anything (`v7.0.0`)
منظومة الهندسة العكسية الاحترافية (**274 أداة MCP** و5 مهارات متزامنة مع `morluto/rea@rea-agents-7.0.0`). تدعم تفكيك وتحليل ملفات الـ Native الثنائية (PE, ELF, Mach-O) عبر Ghidra (مع تعريف تواقيع الدوال والـ structs) و**Hex-Rays IDA MCP** و**Kuna x86-64 PE** وRizin وCutter وGDB وFrida، إضافةً إلى استخراج Firmware/Packages دون اتصال (Apple Image4, Qualcomm MBN, UBI, DTBO, 8051, ARM M-profile, RISC-V `ilp32f`, `.pkg`, `.deb`, `.vsix`, OCI, ISO 9660, UnityFS LZMA)، فحص YARA، سجلات Kubernetes/auditd/systemd، تطبيقات الويب وElectron (`structure-only` وExpo Router)، تطبيقات Android (`jadx-headless-mcp 0.8.0` / ADB / APKTool / JEB)، و`mitmdump 12.3.1` وحزم PCAP.

### 3. Exa Search (`v3.5.1`)
محرك استرجاع المعلومات الدلالي عالي الدقة (يعمل مباشرة عبر `node exa-mcp-server/dist/stdio.cjs` مع **3 أدوات** و5 مهارات متزامنة مع `exa-labs/agent-skills`). يقوم بالبحث في صفحات الويب الحقيقية واستخراج النصوص المنظفة وتشغيل وكيل البحث المتعدد الخطوات `agent_run` واسترجاع أخبار ومعلومات الشركات وتوليد قوائم العملاء.

### 4. Snyk Security (`v2.1.0` — CLI `v1.1309.1`)
أداة الفحص الأمني الصارم (**14 أداة MCP**) للكود المصدري (SAST) والحاويات (Docker) وملفات البنية التحتية ككود (IaC) وقوائم التبعيات البرمجية (SCA / SBOM / AIBOM / `package_health_check` / `breakability_check`)، مع فحص تسريب المفاتيح السرية (Secret Scan).

### 5. Serena Code Agent (`v2.1.0`)
وكيل الملاحة الدلالية الذكي للأكواد (**30 أداة MCP**، رخصة `GPL-3.0-or-later`). يتكامل مباشرة مع خوادم بروتوكول اللغة (LSP) لتتبع استدعاءات الدوال، استعراض شجرة الرموز (AST)، إعادة تسمية وتعديل الدوال بدقة جراحية، مع إصلاح تعليق `stdio` على Windows (`#2270`) ودعم الترميزات المتعددة (`#2274`).

### 6. Context7 (`v4.9.7`)
أداة استدعاء التوثيقات الرسمية المحدثة للمكتبات والأطر البرمجية (**أداتان MCP**: `resolve-library-id` و`query-docs` مع دعم معامل `version` الصريح بدلاً من إلحاقه بالمعرّف) لمنع الاعتماد على توثيقات قديمة أو واجهات ملغاة.

### 7. Telegram Bot API (`v21.0.0`)
منظومة **Telegram Bot API** المحلية الشاملة بمعمارية **MCP `2025-11-25`** بـ **6 شظايا كسولة (Brotli-11)** ومحرك بحث هجين رباعي الطبقات **4-Plane Hybrid RRF (`BM25F + Proximity + Trigram/Damerau + Exact k=60`)** يعمل **بدون إنترنت أو مفاتيح API أو أي تبعيات npm** وبزمن إقلاع **`2 ms`** فقط، ومخرجات **Markdown تحريرية غنية** (مع خيار `format: "json"` / `structuredContent`)، إلى جانب **11 مهارة معزولة** وتوجيه دائم (`rules/AGENTS.md`) ومدقق ثابت متعدد اللغات **`tg_audit.py` (`135` قاعدة)**:
* **15 أداة MCP `2025-11-25` (`69` Resource + `6` قوالب URI + `16` Prompts + `completion/complete`):** `resolve_telegram_topic` و`query_telegram_docs` (`68` مرجعاً شاملة `10` توثيقات رسمية حرفية من `core.telegram.org`)، `inspect_telegram_method` (**`194`** دالة Bot API `10.5`)، `inspect_telegram_type` (**`426`** نوعاً رسمياً)، `inspect_telegram_webapp` (**`34`** جدول Mini Apps JS SDK)، `find_telegram_symbol`، `diff_telegram_versions` (**`29`** إصداراً من `7.0` إلى `10.5`)، `get_telegram_recipe` (**`61`** وصفة إنتاجية عامة في `14` فئة)، `lookup_telegram_spec` (**`18`** جدول مواصفات تشمل `group-moderation-and-errors`, `reclamation-and-alerts`, `subscription-isolation`, `meta-factory-specs`, `auth-flows`, `deep-links`, `system-ids-stickers`, `heading-scale`, `serverless-sdk`, `media-limits`, `mtproto-map`)، `validate_telegram_payload` (**`16` وضعاً حتمياً**: `moderation-and-fsm`، `idle-reclamation`، `subscription-isolation`، `meta-factory-capacity`، `phone-e164`، `deep-link`، `rich-html`، `rich-ast`، `widget-html` بضغط RFC 1950 zlib-9، `callback-data`، `utf16-offsets`، `chat-id`، `stars-math`، `factory-budget`، `mtproto-range`، `tgcloud-config`)، `glob/grep/read_telegram_source` (`< 1 ms`)، `audit_telegram_code`، و`get_telegram_evidence`.
* **التنصيب المسبق، سيادة المالك، اشتراكات النجوم وحسابات الأعمال (`telegram-bot-api`):** فصل سجل التدقيق الثابت `installer_id` عن المالك الحقيقي `owner_id` (منع تسرّب بوتات العملاء لقائمة «بوتاتي» للمثبّت ومنع احتفاظ الأدمن المقال بالصلاحية CWE-863)، التنصيب المسبق للعملاء قبل أول `/start` بربط فوري عبر المعرّف الرقمي 64-bit الثابت أو `KeyboardButtonRequestUsers`/`UsersShared` أو MTProto مع الربط التلقائي الصفري عند أول دخول وتتبع الحظر بـ `my_chat_member` وروابط `/start` المحمية بـ `1–64` حرفاً، Managed Bots (`PreparedKeyboardButton`)، اشتراكات النجوم المتكررة (`subscription_period: 2592000` وسقف `10000` نجمة)، وصلاحيات `BusinessBotRights`.
* **إدارة المجموعات، FSM، الأخطاء والنشر الآمن (`telegram-bot-api`):** عزل حالات الـ FSM بمفتاح `(factory_id, bot_id, chat_id, user_id)` والتسلسل لكل مستخدم، الترقيم الخالي من الحالة بـ `64B`، مواضيع المنتديات في المجموعات والخاص (`message_thread_id`) و`sendPaidMedia` (`1..25000` نجمة)، حماية المجموعات ومضاد التفليش والوضع الليلي وفخاخ الإشراف (`until_date < 30s`، `only_if_banned: true`، `use_independent_chat_permissions: true`، تجزئة `deleteMessages` لـ `100` رسالة)، تفعيل `allowed_updates` الصريح، معالجة `409 Conflict` و`migrate_to_chat_id` وتقسيم HTML الآمن تحت `4096` حرفاً، والإغلاق المتدرج بـ `SIGTERM` واختبارات بيئة Telegram Test DC الرسمية.
* **منصة «مصنع المصانع»، العزل رباعي الطبقات، التنبيهات وتنظيف البوتات الخاملة لـ 10 أيام (`telegram-meta-factory-platform`):** المرجع الكامل لبناء SaaS متعدد الطبقات (`Meta-Factory → Tenant Factories → Sub-Bots → Chats`): فصل طبقات الاشتراك الأربع، خط أنابيب تنبيهات الاشتراك المعزول (T-24h ← فترة السماح 72h ← الانتهاء النهائي بتوكن المصنع الأب وأزرار التجديد ومعالجة `403` دون حلقات لانهائية + حارس انتهاء المصانع B2B كل 30s)، محرك تنظيف البوتات المجانية الخاملة لمدة **10 أيام** (تجميع النشاط في الذاكرة كل 60s وتفريغ دفعي بـ `BEGIN IMMEDIATE`، فهرس `idx_factory_tenants_idle` بلا فتح أي قاعدة خاملة، إنذار اليوم 8 ثم اليوم 9 ثم حاجز التحقق الرباعي في اليوم 10 مع استثناء البوتات المدفوعة وبفترة السماح وتوجيه الإنذار بتوكن المصنع الأب)، ومشرفو التشغيل (حوكمة `ResourceGovernor` ثنائية المسار، ميزانية LRU ديناميكية عبر `MemAvailable` + `RLIMIT_NOFILE`، تسييج تحديثات الـ Webhook بعد التفعيل، بصمة التعديل `edit_fingerprint`، وتنظيف المجلدات اليتيمة بأمان) إلى جانب `VACUUM INTO`/Litestream وتدوير `KEK`/`DEK`.
* **إدارة جلسات MTProto والمصادقة بـ QR والهاتف والمكالمات الصوتية (`telegram-mtproto-auth-and-voice-calls`):** بصمة `initConnection` المستقرة (`Samsung Galaxy S24`) وقفل ملف `.session` الأحادي لمنع `AUTH_KEY_DUPLICATED`، تسجيل الدخول بـ QR (`exportLoginToken` -> `MigrateTo` -> `importLoginToken` + معالجة `SESSION_PASSWORD_NEEDED` بـ SRP-6a في الحالتين)، تطبيع أرقام الهواتف المحلية (`077`/`078` العراق مقابل الأردن، مصر، السعودية، الإمارات، بريطانيا، روسيا، والأرقام العربية/الفارسية مع استثناء الصفر لإيطاليا وغيرها وFragment `+888`)، معالجة `SentCodeTypeFirebaseSms` و`SentCodePaymentRequired`، المكالمات الجماعية وبث RTMP وStream Mode، والاسترجاع الذكي التلقائي لحظر المساعد عبر `getChatMember` + `unbanChatMember`.
* **تسجيل الدخول الرسمي OIDC وGateway API والروابط والملصقات ومعرّفات النظام (`telegram-login-gateway-links-and-stickers`):** بروتوكول "Log In With Telegram" الرسمي عبر `oauth.telegram.org` (PKCE `S256` وJWKS وإصلاح `COOP: same-origin-allow-popups` وشرط `EdDSA` والتمييز الحاسم بين `SHA256(token)` و`WebAppData` HMAC)، بوابة Telegram Gateway API (`$0.01`/رمز، استرداد تلقائي ضمن `ttl` `30..3600s` وتوثيق Webhook)، الدليل الكامل للروابط العميقة (`26` نطاقاً فرعياً محجوزاً ومنع `-100` داخل `t.me/c/`)، مواصفات الملصقات والإيموجي المخصص (`.TGS` و`.WEBM` VP9 بلا صوت و`100x100` و`needs_repainting`)، برامج الإحالة `StarRef` وبيئة الاختبار `/test/`، وحماية معرّفات النظام (`777000`/`1087968824`/`136817688`) و`sender_chat` وفخ `ChatMemberRestricted.is_member` والهجرة الذرية `migrate_to_chat_id`.
* **Telegram Serverless (`tgcloud`) وManaged Bots ومنصة الـ AI (`telegram-serverless-and-managed-bots`):** التوثيق الرسمي الكامل لـ `tgcloud` (V8، SQLite بلا FKs، `cache`/`kv` `64 KB`، `tasks.enqueue` بثواني Unix حتى `24h`، cron UTC، `app<id>.tgcloud.ai` و`endpoints/`)، وCloudflare Workers `ctx.waitUntil`، وManaged Bots (`getManagedBotToken`, `replaceManagedBotToken`, `setMySettings`, `BotFullInfo`)، والبث المتدفق للـ AI (`can_stop`)، وGuest Mode وGuard Bots وChecklists.
* **كاش الوسائط `file_id` والبث الصفري بلا قرص ومصانع البوتات وRich UI (`telegram-media-caching-and-streaming`, `telegram-rich-ui-and-buttons`, `telegram-bot-factory-hyperscale`, `telegram-floodwait-and-webhooks`, `telegram-widgets-stars-and-miniapps`):** مصفوفة `file_id` وتجديد التوكن مقابل تبديل البوت، قناة الكاش المشتركة + `copyMessage`، البث الصفري `127.0.0.1:0` HTTP `206` عبر `upload.getFile` (`512 KiB`, `FILE_MIGRATE 303`, `FILE_REFERENCE_EXPIRED`)، مقاسات `h1`–`h6` وأنماط الأزرار الثلاثة والتحديث الحي، مصانع البوتات متعددة اللغات بعزل سيادي سداسي، استجابة `429` صفرية القيود الوهمية + دمج لوحات `0ms` و`#636`، ودجات Layer 233 (`4KB` zlib-9)، مدفوعات Stars الذرية، ومصادقة Mini App بـ Ed25519.

### 8. Rust Production Suite (`v5.6.0` — Edition 2024 / Rust 1.85–1.101.0)
حزمة هندسة الأنظمة الإنتاجية بلغة **Rust** على مستوى شركات الإنتاج العملاقة (موثّقة عبر Exa حتى **ديسمبر 2026**)، مبنية على توجيه دائم (`rules/AGENTS.md`) و**9 مهارات معزولة** مدعومة بـ **34 دليلاً مرجعياً موثقاً بـ Exa** وأداتين محليتين (`rust_audit.py` بـ **74 قاعدة فحص ثابت** + `rust_config_gen.py` مع قوالب `multi-tenant-daemon` و`realtime-telemetry`):
* `rust-production-core`: عقد **Rust Edition 2024 و1.85–1.101.0** (`SyncView`, `#[optimize(size|speed|none)]`, `profile.trim-paths = "object"`, `build.profile`/`install.profile`, `!`, نواة `Allocator`, `DropGuard` + تحذير إسقاطه، `let` chains لـ Ed. 2024، `NumBuffer`, `cargo::unused_dependencies`, `global-min-publish-age`، وتمييز دقيق لـ Nightly-Only و`rust-lld` على `x86_64` فقط).
* `rust-tokio-async`: **Tokio `1.48–1.55.0`** (إخراج `parking_lot` من `full` في `1.55.0`، استقرار `LocalRuntime`، وتفصيل `RuntimeMetrics` المستقر مقابل `tokio_unstable`)، منع الـ Blocking، `select!` الآمن للإلغاء، الإغلاق بـ 5 مراحل، و**Linux `io_uring` / Thread-per-Core (`compio`/`monoio`)**.
* `rust-networking-and-protocols`: ضبط TCP (`TCP_NODELAY`/`TCP_USER_TIMEOUT`)، `Framed`، تفادي سباق `IncompleteMessage` في HTTP/1.1 (`pool_idle_timeout < nginx/ALB`)، HTTP/2، QUIC/HTTP/3 (`quinn`)، **gRPC (`tonic`)**، **WebSockets**، وصمود SRE (ميزانية Retry 10% و**Transactional Outbox**).
* `rust-architecture-and-clean-code`: معمارية **Cargo Virtual Workspace** المسطّحة (`crates/*`) و**Hexagonal Modular Monolith** بحدود المترجم، **Functional Core / Imperative Shell**، `cargo xtask` و`ADRs`، ومعمارية **خوادم Multi-Tenant Hyperscale** (`CompactMap`+`OnceLock`، `task_local!` الآمن، SQLite منخفض الذاكرة + مسار `(dev, ino)`، خزينة `XChaCha20-Poly1305`، UDS/`SO_REUSEPORT`، ومسجّل ملفات بتدوير `15 MiB`).
* `rust-concurrency-and-unsafe`: الذريات (`Atomic*::update`)، `SyncView` (`1.101.0`)، منع Deadlock في `DashMap`، سلامة `unsafe`/FFI، و**Miri وTSan وASan وLoom وKani**.
* `rust-axum-and-security`: **Axum `0.8.9`** وميزانيات الرفع الثلاثية، **Post-Quantum TLS 1.3 (`rustls 0.23.49` + `aws-lc-rs` بحصص `X25519MLKEM768` + `SECP384R1` وبنّاء `builder_with_provider`)**، **`reqwest 0.13.5`** (`rustls` افتراضي و`query`/`form` اختياري ودفاع **SSRF خماسي الطبقات**)، `cap-std`، عزل **Linux `landlock` (ABI `1–12`)**، وحدات **`systemd` (`Type=notify`/`WatchdogSec`)**، وسلسلة التوريد (`cargo-auditable 0.7.8`/`cargo-vet 0.10.5`/`cargo-deny 0.22.3`).
* `rust-performance-and-memory`: Zero-Copy (`Bytes`/`Cow`/`NumBuffer`)، محاذاة الحقول، **`tikv-jemallocator 0.8.0` (`jemalloc 5.4.0`)**، **Live Heap Profiling بـ `jemalloc_pprof 0.10.0`**، مؤشرات الإطار `-C force-frame-pointers=yes` لـ `perf`/eBPF، ومقاييس **`tokio::runtime::RuntimeMetrics`**.
* `rust-storage-and-sqlite`: `BufWriter` + الكتابة الذرية على Linux، **SQLite `3.55.0` WAL (`rusqlite 0.44` / `sqlx 0.9.1` / `libsql 0.10` + `PRAGMA optimize=0x10002` ومنع مجاعة Checkpoint)**، **PostgreSQL `sqlx`** (`FOR UPDATE SKIP LOCKED`، `UNNEST`) و**Redis**.
* `rust-testing-and-observability`: **`cargo-nextest 0.9.154`**، `#[tokio::test(start_paused = true)]`، `tower::oneshot`، `#[sqlx::test]`، `wiremock`، `proptest`، `fail-rs`، توافق **OpenTelemetry `0.33.1` ↔ `tracing-opentelemetry 0.34.0`** وW3C `traceparent`، **مدرّجات زمن الاستجابة الحية الخالية من القفل (`AtomicU64` + `p50/p95/p99`)**، Middleware لـ Axum `0.8`، وقانون **حظر القياسات الوهمية** وأخذ عينات Linux `/proc` خارج عمّال Tokio.

### 9. Go Production Suite (`v4.0.0` — Go 1.24–1.27+)
حزمة هندسة الأنظمة الإنتاجية بلغة **Go (Golang)** على مستوى شركات الإنتاج العملاقة، مبنية على توجيه دائم (`rules/AGENTS.md`) و**8 مهارات معزولة** مدعومة بـ **32 دليلاً مرجعياً موثقاً بـ Exa** وأداتين محليتين (`go_audit.py` بـ **55 قاعدة فحص ثابت** + `go_config_gen.py`):
* `go-production-core`: عقد **Go 1.24–1.27** (Generic Methods، **`encoding/json/v2` و`jsontext`**، `new(expr)`، `errors.AsType[T]`، Swiss Tables، ومحديثات `go fix` 1.27)، أدلة Uber/Google، `golangci-lint v2`، و`govulncheck`.
* `go-concurrency-and-context`: `context.Context`، `sync.WaitGroup.Go`، `errgroup.SetLimit`، `signal.NotifyContext`، وبروفايل **`goroutineleak` (Go 1.27 GA)** و`goleak`.
* `go-networking-and-protocols`: `net.KeepAliveConfig` + `TCP_USER_TIMEOUT`، `http.HTTP2Config`/`Protocols`، `quic-go` HTTP/3، **gRPC** و**ConnectRPC**، **WebSockets** (`coder/websocket` مقابل `gobwas/ws` 1M-conn)، وميزانيات SRE و**Transactional Outbox**.
* `go-architecture-and-clean-code`: **Modular Monolith** (`cmd/`, `internal/app`, `internal/<domain>/internal/`)، **Functional Core / Imperative Shell**، فرض الحدود بـ **`depguard`** و`go list -deps` و`ADRs`.
* `go-http-and-security`: تحصين `http.Server`، **`http.CrossOriginProtection`**، دفاع **SSRF** عبر `Dialer.Control`، عزل **`os.Root`**، عزل **Linux `go-landlock` (`V11`)**، وحدات **`systemd` (`Type=notify`/`WatchdogSec`/cgroup v2 `GOMEMLIMIT`)**، **Post-Quantum TLS `X25519MLKEM768` + FIPS 140-3**، وعشوائية عنوان Heap في Go 1.26.
* `go-performance-and-gc`: **Green Tea GC**، `GOMAXPROCS` الواعي بالحاويات، **False Sharing (`cpu.CacheLinePad`)**، **`runtime/metrics`** بلا STW، BCE، `unique`/`weak`، و`FlightRecorder`.
* `go-data-and-storage`: **SQLite WAL** المزدوج، **PostgreSQL `pgx/v5`** (`pgx.Batch`/`CopyFrom`/`SKIP LOCKED`)، **ترحيلات Expand-Contract بلا توقف (`lock_timeout`, `CREATE INDEX CONCURRENTLY`, `NOT VALID`)**، **`singleflight`**، **Redis `go-redis/v9`**، و**Kafka (`twmb/franz-go`) + NATS JetStream (`PullConsumer`)**.
* `go-testing-and-observability`: **`testing/synctest`** + `httptest`، **`testcontainers-go`**، `iotest`/fault chaos، **حارس Profiling الخماسي المقود بالأعراض (`FlightRecorder` + heap + `goroutineleak`)**، وسم **`runtime/pprof.Do`** وأمان طباعة الوسوم في Traceback بـ Go 1.27، و**`log/slog`** وOTEL.

### 10. Apple Design & iOS/macOS 27 Full-OS Binary Intelligence (`v9.2.0`)
منظومة **Apple Design** الكاملة بمعمارية **MCP `2025-11-25`** و**7 شظايا كسولة (`1.98 MB` Brotli-11)** ومحرك بحث هجين رباعي الطبقات **4-Plane Hybrid RRF (`BM25F + Positional Proximity + Character Trigram/Damerau-Levenshtein + Exact Symbol/Hex k=60`)** يعمل **بدون إنترنت أو مفاتيح API أو أي تبعيات npm** وبزمن إقلاع **`3–4 ms`** فقط ومخرجات **Markdown تحريرية غنية بالجداول والأكواد الجاهزة** (مع قناة `format: "json"` / `structuredContent` اختيارية) و`0` unknowns من **`221` سجل REA** عبر **`110` ثنائيات ARM64e (`2,186,037` دالة موثّقة)**:
* **15 أداة MCP `2025-11-25` (`41` Resource + `6` قوالب URI + `10` Prompts + `completion/complete`):** `resolve_apple_topic` (`40` مرجعاً أساسياً `/apple/*`)، `query_apple_docs` (`6,000` توكن افتراضياً حتى `16,000` مع ربط تلقائي بالوصفات والكلاسات والشيدرات)، **`inspect_apple_class`** (تفريغ مباشر لـ **`5,986` كلاس ObjC بـ `106,173` دالة و`40,680` ivar بإزاحات البايتات** و**`4,426` بنية Swift5 `__swift5_fieldmd`**)، `glob_apple_source` (`383` ملفاً في `<1 ms`)، `grep_apple_source` و`read_apple_source` (`194` شيدر AIR 2.9 `.ll` و`96` ملف تفكيك ARM64e `.asm` و`34` حافة أجهزة iPhone `BoundingPathData`)، `find_apple_symbol`، `diff_apple_versions`، `get_apple_recipe` (**`532` وصفة ثنائية** تشمل `Weather.app` "Parasol" و`WeatherMaps` annotations/scrubber/scales و`MapKit` Liquid Glass controls وعداد الضغط وبوصلة الرياح 108/168 شرطة وطيف Beaufort الـ 13 لوناً وWebKit/Safari 120 Hz وUIKit Curve 7 وSwiftUI و`_UIFluidSlider` و`CAHighFrameRateReason` و`SpringBoardHome` بـ 40 كلاس وWeatherCore وDock/SkyLight وUIKeyboard وCharts وRealityKit 3DGS وwatchOS وWallet وApple Intelligence)، `get_apple_shader` (`19` شيدر 1:1 + `4,100` AIR مفكّك الثوابت العشرية IEEE-754 عبر `79` `.metallib` + `194` `.ll` كامل)، `lookup_apple_asset` (`10,398` SF Symbols و`838` لوناً فريداً عبر `44` فهرساً على أنظمة Apple الخمسة)، `compute_apple_math` (**`14` وضعاً حسابياً دقيقاً**: `snell`، `vrr-velocity`، `dock-genie`، `fluid-curve` مع مولّد CSS `linear()` 120 Hz وحسم `allowsOverdamping=NO @ 0x1842fa650`، `scroll-paging`، `rubber-band`، `dynamic-island`، `spring-presets` بـ **`45` زنبركاً**، `holographic-foil`، `pip-stash`، `concentric`، `momentum`، `ycc-matrix`، `contrast`)، `export_apple_tokens` (`W3C DTCG 2025.10`/`CSS`/`Tailwind v4`/`SwiftUI`)، `audit_apple_glass` (`30` قاعدة)، و`get_apple_evidence`.
* **8 مهارات معزولة (`skills/`) + توجيه دائم (`rules/AGENTS.md`) + مدقق `scripts/apple_audit.py` (`30` قاعدة `AD01`–`AD30`):** تغطي بصريات Snell/Fresnel/13-tap/CASDF/CoreMaterial3D، فيزياء `_UIFlexInteraction` و`ScrollPocket v8`، سلاسة النظام الكاملة (ProMotion VRR + WebKit 120 Hz + UIKit Curve 7 + SwiftUI + `_UIFluidSlider` + `SpringBoardHome` + Dynamic Island + Photos + Now Playing + Notes)، الإبداعات البصرية (Wallet Foil + Apple Intelligence/Siri + Lift Subject + Activity Rings + State of Mind + PiP/Maps 3D)، الأنظمة المتخصصة (macOS Dock Genie/SkyLight + UIKeyboard + SwiftUI Charts + RealityKit 3DGS + watchOS)، طقس `WeatherUI VFX136`، والخطوط العربية `SF Arabic` ومعايير الوصول.

---

## 3. نظام عزل المفاتيح (`keys/keys.json`)

تعتمد الحزمة على ملف مركزي مستقل لإدارة مفاتيح الـ API دون المساس بملفات الإضافات:

```json
{
  "CONTEXT7_API_KEY": "",
  "EXA_API_KEY": "",
  "SNYK_TOKEN": ""
}
```

- المفاتيح اختيارية بالكامل؛ تعمل إضافات Apple Design و REA و Serena و Frontend Taste و Telegram Bot API و Rust Production Suite و Go Production Suite محلياً بالكامل دون الحاجة لأي مفتاح خارجي.
- تُحقن المفاتيح تلقائياً في ملفات تهيئة الـ MCP (`mcp_config.json`) الخاصة بكل ملحق أثناء التثبيت، وتظل محفوظة في بيئة المستخدم المحلية فقط.

---

## 4. دليل التثبيت (Installation Guide)

### على نظام Windows (طريقتان)

#### الطريقة الأولى: التثبيت السريع بنقرة واحدة (موصى بها)
1. افتح مجلد الحزمة.
2. انقر نقراً مزدوجاً على الملف **`install.bat`**.

#### الطريقة الثانية: عبر PowerShell
افتح نافذة PowerShell داخل مجلد الحزمة ونفّذ:
```powershell
.\install.ps1
```

---

### على أنظمة Linux / macOS أو السيرفرات السحابية (VPS)

1. افتح التيرمنال داخل مجلد الحزمة.
2. امنح صلاحية التنفيذ للسكربت ثم ابدأ التثبيت:
```bash
chmod +x install.sh && ./install.sh
```

يقوم سكربت التثبيت تلقائياً بالآتي:
- التحقق من وجود الحزم الأساسية عبر `npm`.
- نسخ الإضافات بكافة مهاراتها المعزولة إلى مسار إعدادات المستخدم (`~/.gemini/config/plugins/`).
- بناء ملفات تهيئة MCP وتوزيع المسارات والمفاتيح وفق بنية نظام التشغيل.
- تهيئة ملف جلسات المصادقة `mcp_oauth_tokens.json` لضمان استقرار التشغيل.

---

## 5. دليل التحديث الفوري (Instant Update Guide)

لتحديث جميع الإضافات وحزم الـ npm العالمية المرتبطة وسحب أحدث التحسينات من المستودع مع الحفاظ الكامل على مفاتيحك السرية:

### على نظام Windows
- **الطريقة المباشرة:** انقر نقراً مزدوجاً على **`update.bat`**.
- **أو عبر PowerShell:**
```powershell
.\update.ps1
```

### على أنظمة Linux / macOS
```bash
chmod +x update.sh && ./update.sh
```

يقوم سكربت التحديث تلقائياً بالآتي:
1. **حماية وعزل المفاتيح:** قراءة المفاتيح المحلية من `keys/keys.json` وتأمينها في الذاكرة لمنع مسحها.
2. **سحب التحديثات (Git Sync):** سحب أحدث النسخ من المستودع الرسمي (`origin/main`) عبر الـ Rebase التلقائي.
3. **تحديث حزم NPM:** جلب أحدث إصدارات الحزم العالمية (`@upstash/context7-mcp`, `exa-mcp-server`, `snyk`, `rea-agents`).
4. **نشر وتوزيع الإضافات:** تحديث كافة المهارات المعزولة وملفات الإضافات في `~/.gemini/config/plugins/`.
5. **إعادة حقن المفاتيح ومصادقة المنصات:** توليد ملفات `mcp_config.json` وضخ المفاتيح المحفوظة تلقائياً.

---

## 6. فحص الحالة والتحقق (Health Verification)

بعد اكتمال التثبيت أو التحديث، أعد تشغيل أو تحديث واجهة **Antigravity** عبر اختصار `Ctrl + R`، ثم يمكنك التحقق عبر موجه الأوامر:

```powershell
# فحص عدد مهارات Frontend Taste المنشورة (يجب أن يكون 69)
(Get-ChildItem -Path "$HOME\.gemini\config\plugins\frontend-taste\skills" -Directory).Count

# فحص نظافة النطاق العام (يجب أن يظهر 0 مهارات حرة)
(Get-ChildItem -Path "$HOME\.gemini\config\skills" -ErrorAction SilentlyContinue).Count
```

---

## 7. هيكل مجلدات المشروع (Repository Structure)

```text
├── assets/
│   └── logo.svg                 # الشعار الرسمي للحزمة (7-Module Antigravity Hex Matrix)
├── keys/
│   └── keys.json                # ملف المفاتيح المعزولة (فارغ افتراضياً)
├── plugins/
│   ├── apple-design/            # ملحق Apple Design & iOS/macOS 27 Full-OS (v9.2.0: 15 أداة MCP 2025-11-25 7-Shard Hybrid-RRF + 110 ثنائيات / 2,186,037 دالة + 40 مرجعاً + 532 وصفة + Weather.app Parasol & WeatherMaps/MapKit + 5,986 ObjC & 4,426 Swift5 + 4,100 AIR / 194 .ll + 14 وضع حساب / 45 زنبركاً + apple_audit.py / 30 قاعدة)
│   │   ├── assets/logo.svg
│   │   ├── mcp/                 # خادم MCP صفري التبعيات (server.mjs + lib/* + vault/*.br)
│   │   ├── mcp_config.json
│   │   ├── plugin.json
│   │   ├── README.md
│   │   ├── rules/AGENTS.md
│   │   ├── scripts/apple_audit.py
│   │   └── skills/              # 8 مهارات معزولة (MCP, Optics, Physics, Fluidity/Stock Apps, Creative FX/Wallet/AI, Dock/Keyboard/Charts/3DGS/watchOS, Weather VFX, Assets/Typography/Haptics)
│   ├── context7/                # ملحق جلب التوثيقات المحدثة
│   ├── exa/                     # ملحق البحث الدلالي الذكي
│   ├── frontend-taste/          # ملحق هندسة المواقع وSVG والواجهات (69 مهارة)
│   │   ├── assets/logo.svg
│   │   ├── plugin.json
│   │   ├── README.md
│   │   ├── rules/AGENTS.md
│   │   └── skills/              # المهارات الـ 69 المعزولة بالكامل مع أدوات الفحص
│   ├── rea/                     # ملحق الهندسة العكسية (274 أداة — v7.0.0)
│   ├── rust/                    # ملحق هندسة Rust الإنتاجية (v5.6.0: 9 مهارات + 34 دليلاً + أداتا CLI / 74 قاعدة)
│   │   ├── assets/logo.svg
│   │   ├── plugin.json
│   │   ├── README.md
│   │   ├── rules/AGENTS.md
│   │   └── skills/              # rust-production-core (مع rust_audit.py و rust_config_gen.py) + 8 مهارات
│   ├── golang/                  # ملحق هندسة Go الإنتاجية (8 مهارات + 32 دليلاً + أداتا CLI / 55 قاعدة)
│   │   ├── assets/logo.svg
│   │   ├── plugin.json
│   │   ├── README.md
│   │   ├── rules/AGENTS.md
│   │   └── skills/              # go-production-core (مع go_audit.py و go_config_gen.py) + 7 مهارات
│   ├── serena/                  # ملحق التنقل الدلالي للأكواد (LSP)
│   ├── snyk/                    # ملحق الفحص والحماية الأمنية
│   └── telegram-bot-api/        # ملحق Telegram Bot API (v20.0.0: 15 أداة MCP 2025-11-25 6-Shard Hybrid-RRF + 194 دالة & 426 نوعاً & 34 جدول WebApps & 29 Changelog + 67 مرجعاً + 59 وصفة + 18 جدول مواصفات + 11 مهارة + 16 وضع validate + tg_audit.py / 130 قاعدة)
│       ├── assets/logo.svg
│       ├── mcp/                 # خادم MCP صفري التبعيات (server.mjs + lib/* + vault/*.br)
│       ├── mcp_config.json
│       ├── plugin.json
│       ├── README.md
│       ├── rules/AGENTS.md
│       └── skills/              # 11 مهارة معزولة (Master+57 Refs+tg_audit.py, MCP, Multi-Tenant Factories/Subscriptions/Dunning/10-Day Reclamation/Supervisors, MTProto Auth/Calls, OIDC/Gateway/Links/Stickers, Serverless/Managed Bots, Media Caching/Zero-Disk Streaming, Rich UI/h1-h6/Buttons, Bot Factory, FloodWait/Webhooks, Widgets/Stars/MiniApps)
├── install.bat                  # مشغل التثبيت السريع لنظام Windows
├── install.ps1                  # سكربت التثبيت البرمجي لـ PowerShell
├── install.sh                   # سكربت التثبيت الموحد لـ Linux و macOS
├── update.bat                   # مشغل التحديث الفوري لنظام Windows
├── update.ps1                   # سكربت التحديث البرمجي لـ PowerShell
├── update.sh                    # سكربت التحديث الموحد لـ Linux و macOS
└── README.md                    # هذا التوثيق الرسمي
```

---

<p align="center">
  <sub>صُممت هذه الحزمة وفق أعلى معايير هندسة البرمجيات والنقاء الإمبيريقي لبيئة Google Antigravity.</sub>
</p>
