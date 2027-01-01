<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Antigravity Plugins Suite Logo" />
</p>

<h1 align="center">Antigravity Plugins Suite</h1>

<p align="center">
  <strong>حزمة إضافات متكاملة لمنصة Google Antigravity</strong><br>
  11 إضافة رسمية &bull; 370 أداة MCP برمجية &bull; 77 مهارة معزولة وموثّقة &bull; 366 قاعدة فحص ثابت
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-Antigravity%202.0%2B-blue?style=flat-square" alt="Antigravity 2.0+" />
  <img src="https://img.shields.io/badge/Plugins-11%20Active-emerald?style=flat-square" alt="11 Plugins" />
  <img src="https://img.shields.io/badge/Skills-77%20Verified-purple?style=flat-square" alt="77 Skills" />
  <img src="https://img.shields.io/badge/Transport-Remote%20HTTP%20%2B%20Offline%20Vaults-orange?style=flat-square" alt="Transports" />
  <img src="https://img.shields.io/badge/OS-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey?style=flat-square" alt="Cross Platform" />
</p>

---

## 0. التثبيت التلقائي عبر الذكاء الاصطناعي (Copy-Paste AI Install Prompts)

انسخ أحد البرومبتات التالية وأرسله مباشرة إلى **Google Antigravity** (أو أي وكيل ذكاء اصطناعي يمتلك صلاحية تشغيل الأوامر) ليتولّى تنزيل الحزمة وتثبيتها والتحقق منها بالكامل نيابةً عنك على **Windows** أو **Linux** أو **macOS**.

### الخيار أ — تثبيت الحزمة الكاملة (جميع الـ 11 بلوقن تلقائياً)

```text
قم بتثبيت حزمة إضافات Antigravity Plugins Suite كاملةً من المستودع الرسمي:
https://github.com/FLEX-GHOST/antigravity-plugins.git

نفّذ الخطوات التالية بالترتيب وبدقة دون اختصار:
1. تحقّق من نظام التشغيل الحالي والأدوات المطلوبة (`git`, `node`, `npm`، و`uv` لـ Serena). إذا كانت أداة أساسية مفقودة فأخبرني بوضوح قبل المتابعة.
2. إذا لم يكن المستودع موجوداً محلياً، استنسخه إلى مجلد نظيف (مثل `~/antigravity-plugins`) عبر `git clone https://github.com/FLEX-GHOST/antigravity-plugins.git`. وإذا كان موجوداً مسبقاً فحدّثه عبر `git pull --ff-only origin main`.
3. اسألني سؤالاً مختصراً واحداً فقط: هل أريد إدخال مفاتيح API الاختيارية (`EXA_API_KEY`, `CONTEXT7_API_KEY`) عبر المعاملات (`-ExaKey` / `-Context7Key`) أم المتابعة بالمفاتيح المحفوظة في `~/.gemini/config/antigravity-plugins.keys.json`؟ (لا تطبع أي مفتاح في السجل ولا ترفعه إلى Git أبداً).
4. شغّل سكربت التثبيت الأصلي المناسب لنظامي من داخل مجلد المستودع:
   - على Windows (PowerShell): `.\install.ps1`
   - على Linux / macOS: `chmod +x install.sh update.sh scripts/suite-manager.sh && ./install.sh`
5. بعد انتهاء التثبيت، تحقّق عملياً وأعطني تقريراً مختصراً يثبت:
   - وجود مجلدات البلوقنات الـ 11 كاملة داخل `~/.gemini/config/plugins/` (`apple-design`, `context7`, `exa`, `frontend-taste`, `golang`, `rea`, `rust`, `saql`, `serena`, `telegram-bot-api`, `unslop`).
   - عدم وجود أي ملف `auth.json` متعارض أو أي بقايا لـ `snyk`.
   - نظافة المجلد العام `~/.gemini/config/skills/` (يجب أن يحتوي على `0` مهارات حرة غير معزولة).
   - صلاحية ملفات `mcp_config.json` المولّدة لجميع البلوقنات السبعة المعتمدة على MCP.
6. أخبرني عند الانتهاء بإعادة تحميل نافذة Antigravity عبر `Ctrl + R` لتفعيل الإضافات.
```

### الخيار ب — تثبيت بلوقن محدّد فقط (Selective Install)

استبدل `frontend-taste` بالبلوقن أو البلوقنات التي تريدها من القائمة:
`apple-design` | `frontend-taste` | `rust` | `golang` | `saql` | `unslop` | `telegram-bot-api` | `rea` | `exa` | `context7` | `serena`

```text
أريد تثبيت البلوقن التالي فقط: [frontend-taste] (يمكنك كتابة أكثر من اسم مفصول بفاصلة)
من المستودع الرسمي: https://github.com/FLEX-GHOST/antigravity-plugins.git

نفّذ الآتي بدقة:
1. استنسخ المستودع إلى مجلد مؤقت أو محلي (`~/antigravity-plugins`) أو حدّثه إن كان موجوداً.
2. انسخ مجلد البلوقن المطلوب فقط من `plugins/<name>` كمرآة نظيفة إلى `~/.gemini/config/plugins/<name>` دون المساس ببقية الإضافات المثبّتة ودون نسخ أي ملف إلى `~/.gemini/config/skills/`.
3. إذا كان البلوقن المطلوب يعتمد على MCP:
   - `apple-design` و`frontend-taste` و`telegram-bot-api`: تعمل محلياً بالكامل بدون أي حزم npm أو مفاتيح (`mcp/server.mjs`).
   - `context7` و`exa`: تعمل مباشرة عبر Remote Streamable HTTP (`https://mcp.context7.com/mcp` و`https://mcp.exa.ai/mcp`) بدون أي تثبيت npm.
   - `rea`: يعمل عبر بيئة معزولة ومؤرّخة بالإصدار في `~/.gemini/config/runtimes/rea/v<ver>/`.
   - `serena`: يعمل مباشرة عبر `uv tool install serena-agent`.
   - `rust` و`golang` و`saql` و`unslop`: لا تحتاج أي مفاتيح API (`saql` يتطلب Python 3 ومترجم C++17 عند البناء؛ `unslop` يعمل فوراً على الكود ويتطلب Playwright/ffmpeg فقط عند التقاط روابط حية أو تصيير فيديو Story).
4. تحقّق عملياً من وجود `plugin.json` و`rules/AGENTS.md` ومجلد `skills/` داخل `~/.gemini/config/plugins/<name>` ثم اطلب مني إعادة تحميل Antigravity عبر `Ctrl + R`.
```

### الخيار ج — تحديث البلوقنات المثبّتة مع حماية المفاتيح (Instant AI Update)

```text
حدّث حزمة Antigravity Plugins Suite المثبّتة عندي من https://github.com/FLEX-GHOST/antigravity-plugins.git مع الحفاظ التام على مفاتيحي في `~/.gemini/config/antigravity-plugins.keys.json`:
1. حدّد مجلد المستودع المحلي (أو استنسخه إن لم يوجد) وتأكد من عدم مسح أو طباعة أي مفتاح سري.
2. شغّل سكربت التحديث المناسب لنظامي:
   - على Windows (PowerShell): `.\update.ps1`
   - على Linux / macOS: `./update.sh`
3. تحقّق بعد التحديث من تطابق ملفات البلوقنات الـ 11 في `~/.gemini/config/plugins/` ثم أعطني ملخصاً بالتحديثات واطلب مني ضغط `Ctrl + R`.
```

---

## 1. المعمارية العامة للحزمة (Architecture Overview)

صُممت هذه الحزمة لتوفير بيئة عمل متكاملة ذات كفاءة عالية ومحمية بالكامل لبيئة **Google Antigravity**، مع الالتزام الصارم بمبدأين أساسيين:
1. **عزل النطاق العام (Global Scope Hygiene):** جميع المهارات والتوثيقات والقواعد البرمجية محتواة بالكامل داخل مجلد الملحق الخاص بها، مع الحفاظ على نظافة مجلد المهارات العام (`~/.gemini/config/skills/`).
2. **عزل المفاتيح والمسارات (Zero Hardcoding):** لا تحتوي ملفات الإضافات على أي مفاتيح API أو مسارات ثابتة خاصة بجهاز محدد، حيث يتم حقن المفاتيح والمسارات ديناميكياً أثناء التثبيت.

### جدول الملحقات المضمنة

| الملحق | الإصدار | محرك التشغيل | عدد المهارات | عدد الأدوات | نموذج المصادقة | الغرض الأساسي |
|---|---|---|---|---|---|---|
| **Apple Design** | `v9.6.0` | Offline MCP `2025-11-25` (`1.99 MB` 7-Shard Vault + 4-Plane Hybrid RRF) + Auditor | 8 | 15 | محلي بلا مفاتيح | منظومة هندسة عكسية وتصميم محلية شاملة (`3 ms` إقلاع) بـ `15` أداة MCP `2025-11-25` (`42` مورداً و`6` قوالب URI و`10` أوامر و`completion/complete`) من **`110` ثنائي ARM64e** على iOS/macOS `27.2.1` (**`2,186,037` دالة موثّقة REA** بما فيها `VectorKit` بـ `59,028` دالة): **`41` مرجعاً** (Liquid Glass + سلاسة ProMotion VRR + WebKit/Safari 120 Hz + منحنى UIKit Curve 7 وSwiftUI و`_UIFluidSlider` و`SpringBoardHome` بـ 40 كلاس + **تفكيك `Weather.app` و`WeatherMaps` و`MapKit` و`VectorKit` الكامل (`WeatherMapAnnotationManager` `ZoomLevelCategory` `<4/4..16/>=16` و`displayPriority 750/1000` و`GridLogic::defaultBackgroundColor` `#F9F5ED/#2B2D2F/#515151` و`LabelManager::setEmphasis`، `WeatherMapBackground` `#535559/#F4FAFF/#1260A0`، جدول `MapKit` لـ `CGBlendMode→VKBlendMode` وشيدر `VectorKit` `Textured::texture_blend_fragment`، جدول `BackgroundEffectViewStyle` بـ 5 وسوم: `ScaleView` `ultraThinMaterial 16pt` مقابل `ScrubberView` `UIGlassEffect 40pt` كبسولة كاملة، زر `xmark` الدائري `44pt` وترتيب `overlayMenu→currentLocation`، `OverlayRenderSettings` v1/v2 `hardLight @ 0.75`/`overlay @ 0.88`/`plusLighter @ 0.90`/`aboveOverlay`، `MKMapView(Weather)` `101/102`، شيدرات `WeatherMapsMetalLib` الـ 11/11، خريطة حرارة `-40..+55°C`، مقياس Beaufort للرياح، محاكي جسيمات الرياح، مستويات التكبير الذكي الـ 11) + معمارية `Weather.app` "Parasol" و`WeatherAppSupport` و`MapKit` Liquid Glass** + الجزيرة الديناميكية + الاستوديو + التشغيل الصوتي + الملاحظات وPencilKit + Wallet Foil + Apple Intelligence/Siri + Lift Subject/Rings/State of Mind + PiP/Maps 3D + macOS Dock Genie/SkyLight + UIKeyboard + SwiftUI Charts 3D + RealityKit/CoreRE 3DGS + وجوه ساعة watchOS/OLED APL)، **`5,986` كلاس ObjC (`106,173` دالة و`40,680` ivar)**، **`4,426` بنية Swift5**، **`543` وصفة ثنائية**، **`4,100` شيدر AIR 2.9 (`79` `.metallib` + `197` `.ll` كامل)**، `96` ملف ARM64e، `387` ملفاً افتراضياً، `10,398` SF Symbols، `838` لوناً (`44` فهرساً / 5 أنظمة)، حاسبة `compute_apple_math` بـ **`14` وضعاً** (`45` زنبركاً)، مولّد `export_apple_tokens`، ومدقق `apple_audit.py` (`30` قاعدة) |
| **Frontend Taste** | `v9.6.0` | Offline MCP `2025-11-25` (14-Shard Partitioned Brotli Vault + Hybrid RRF) + 100% Offline Taste Hub MCP App | 25 | 19 (+13 Hub) | محلي بلا مفاتيح | منظومة هندسة الواجهات والتصميم المحلية الشاملة (`2 ms` إقلاع، `19` أداة MCP + `13` أداة لـ **Taste Hub** بدون CDN، `8,468` مكوناً مفحوصاً AST عبر `795` فئة بما فيها `59` TSX أصلي من `shadcn/ui` و`21st.dev`، `677` ثيم OKLCH و`100` Preset بمطابقة ألوان Tailwind v4.3.3 OKLab، `415` خطاً محلياً أوفلاين من `68` عائلة منها `359` خط `29LT` عربي+لاتيني، `4,434` SVG مضمّنة منها `2,886` متحركة + `2,285` أيقونة `Motion TSX` بـ WAAPI حي + `1,432` شعاراً، `7` مواقع Showcase حية كاملة أوفلاين، `18` Moment و`11` Scene و`25` شيدر WebGL2 و`37` مخططاً، `unslop` CC BY 4.0، ومدققات `68` قاعدة UI و`18` قاعدة SVG بصفر ملفات يتيمة) |
| **REA** | `v7.2.0` | Isolated Versioned Node Runtime (`~/.gemini/config/runtimes/rea/v*`) | 7 | 288 | بيئة محلية | الهندسة العكسية (Ghidra ARMv7-A/MIPS32, IDA MCP, Kuna, VB6/OCX, Rizin/Cutter, GDB, Supabase/PostgREST, Firmware/Wheel/romfs, YARA, Web) مع بيئة معزولة بلا تضخم `frida` افتراضياً وبلا قفل ملفات Windows `EPERM` |
| **Exa Search** | `v3.7.0` | Remote Streamable HTTP (`https://mcp.exa.ai/mcp`) | 5 | 4 | OAuth / API Key | البحث الدلالي واستخراج المحتوى ووكيل البحث المتعدد الخطوات (`web_search_exa`, `web_fetch_exa`, `agent_run`, `agent_run_status`) بلا تثبيت npm ومع مزامنة `exa-labs/agent-skills@v2026.12.23` |
| **Serena** | `v2.1.0` | Direct CLI (`uv tool install serena-agent`) | 1 | 30 | بيئة محلية | التنقل الدلالي في الكود وإعادة الهيكلة (LSP / AST) عبر ملف `serena` التنفيذي مباشرة بدون استنساخ Git أو غلاف `uvx` |
| **Context7** | `v4.9.20` | Remote Streamable HTTP (`https://mcp.context7.com/mcp`) | 1 | 2 | OAuth / API Key | جلب التوثيقات البرمجية المحدثة مع دعم معامل `version` وتسجيل دخول OAuth مباشر للاشتراكات (أو مفتاح `ctx7sk-...` اختياري) |
| **Telegram Bot API** | `v21.0.0` | Offline MCP `2025-11-25` (6-Shard Brotli-11 Vault + 4-Plane Hybrid RRF) + Auditor | 11 | 15 | محلي بلا مفاتيح | منظومة **Telegram Bot API** الشاملة (`7.x–10.5`, نوفمبر 2026): معمارية **Pre-Onboarding وسيادة المالك CWE-863 واشتراكات النجوم و`BusinessBotRights`** + **FSM والترقيم ومواضيع المنتديات والوسائط المدفوعة** + **حماية المجموعات ومضاد التفليش والوضع الليلي وفخاخ الإشراف** + **مصانع البوتات والعزل رباعي الطبقات وتنظيف البوتات الخاملة لـ 10 أيام** + **Serverless (`tgcloud`)** + **MTProto Layer `233`** + **OIDC/Gateway** (`2 ms` إقلاع، `15` أداة MCP، `194` دالة، `426` نوعاً، `34` جدول Mini Apps، `68` مرجعاً، `64` وصفة، `16` وضع `validate_telegram_payload`، ومدقق **`tg_audit.py` بـ `139` قاعدة**) |
| **Rust Production Suite** | `v5.6.0` | Native Directive + CLI Auditors | 9 | — | بدون مفاتيح | هندسة Rust الإنتاجية (Edition 2024 / **1.85–1.101.0**، ديسمبر 2026): 34 دليلاً (شامل معمارية خوادم Multi-Tenant Hyperscale والـ Telemetry الحي الخالي من القفل وأخذ عينات `/proc`) + مدقق `rust_audit.py` (74 قاعدة) + مولّد `multi-tenant-daemon` و`realtime-telemetry` + `SyncView`/`#[optimize]`/`trim-paths` + Tokio `1.55.0` + Axum `0.8.9` + Reqwest `0.13.5` + Rustls `0.23.49` PQ + Landlock ABI `1–12` + SQLite `3.55.0` + `jemalloc 5.4`/`jemalloc_pprof 0.10` + OTel `0.33.1`↔`0.34.0` |
| **Go Production Suite** | `v4.0.0` | Native Directive + CLI Auditors | 8 | — | بدون مفاتيح | هندسة Go الإنتاجية (Go 1.24–1.27+): 32 دليلاً + مدقق `go_audit.py` (55 قاعدة) + `go-landlock`/`systemd`/PQ TLS + Kafka (`franz-go`)/JetStream/Expand-Contract DDL + حارس Profiling التلقائي و`pprof` Go 1.27 + Modular Monolith + `synctest`/`testcontainers` |
| **SAQL 3D Stores** | `v1.0.0` | Native C++17 Engine + WebGL 2 + CLI Scaffolder | 2 | — | بدون مفاتيح | بناء متاجر وواجهات منتجات ثلاثية الأبعاد بتصيير **C++17 إجرائي حصراً** وعارض **WebGL 2** حي دون أي توليد صور (`Pythonation/saql-3d-stores`، MIT): مهارتان معزولتان (`saql`, `saql-studio-polish`) + توجيه معزول + محرّك `saql.hpp`/`render.cpp`/`viewer.js` وأدوات `build.py`/`audit.py`/`verify.py` + سكربت تهيئة `saql_init.py` |
| **Unslop** | `v1.0.0` | Native Directive + Node.js ESM Scripts (`snapshot.mjs` / `story.mjs`) | 1 | — | بدون مفاتيح | تحويل الواجهات المصنوعة بالذكاء الاصطناعي (AI-slop UI) إلى واجهات مصمّمة بهوية واضحة عبر **9 مراحل Redline متسلسلة** (`heydamir/unslop` بواسطة Damir Sokolovsky `@heydamir`، CC BY 4.0): 7 مراجع تقنية شاملة RTL (عربي/عبري/فارسي/أردو) وCJK + 5 مراجع بصرية WebP + سكربتات التقاط الصفحات الحية وفيديو التحوّل (`snapshot.mjs`, `story.mjs`) + 3 أمثلة تطبيقية |

---

## 2. تفصيل الملحقات (Plugins Breakdown)

### 1. Frontend Taste & UI/UX Suite (`v9.6.0`)
الحزمة الشاملة لهندسة المواقع، الشعارات والمخططات المتجهية (SVG)، الفن التوليدي، 3D/WebGL، الحركة، فحص الجودة الثابت، وتطبيق **Taste Hub** التفاعلي الأوفلاين بالكامل (`ui://frontend-taste/hub.html`, صفر CDN خارجي). تعمل بمحرك **Offline MCP `2025-11-25` (`14-Shard` Brotli + `2 ms` إقلاع + `mtime` auto-reload)** وتضم **25 مهارة معزولة** (بما فيها `unslop` CC BY 4.0 و`frontend-taste-mcp`) و**`8,468` مكوناً مفحوصاً AST** (`795` فئة + `59` مكون TSX أصلي منها `43` من `shadcn/ui` ومكونات `21st.dev`)، **`677` ثيم OKLCH نهاري/ليلي + `100` Preset** بمطابقة Tailwind v4.3.3 الرسمية (`26` عائلة OKLab)، **`415` خطاً محلياً أوفلاين (`68` عائلة منها `359` خط `29LT` عربي+لاتيني) + `3,076` خط Impeccable + `1,934` خط Google**، **`4,434` أيقونة SVG مضمّنة (`2,886` متحركة) + `2,285` أيقونة `Motion TSX` بمحرك WAAPI أصلي + `1,432` شعاراً**، **`7` مواقع Showcase حية كاملة أوفلاين** (`aura-parfum` بكل العطور الـ 8 عبر جسر `app_get_showcase_asset`، `atlas-glass`، `flyon-ecommerce`، `pour-club`، `sushi-verse`، `weatherly-glass`، `zenith-saas`) + `18` Moment و`11` Scene و`25` شيدر WebGL2 و`37` مخططاً و`413` صورة موثّقة، ومدققات **`audit_frontend_ui` (`68` قاعدة)** و**`ui_review.py` (`50` قاعدة)** و**`audit_frontend_svg` (`18` قاعدة)** بتوافق SHA-256 (`0` ملفات يتيمة عبر `4,836` ملفاً).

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

### 2. REA — Reverse Engineer Anything (`v7.2.0`)
منظومة الهندسة العكسية (**288 أداة MCP** و**7 مهارات** متزامنة مع `morluto/rea@rea-agents-7.2.0` بـ 0 روابط مكسورة). تدعم تفكيك وتحليل ملفات الـ Native الثنائية (PE, ELF, Mach-O) عبر Ghidra (شامل ARMv7-A EABI5 hard-float وMIPS32 o32) و**Hex-Rays IDA MCP** و**Kuna x86-64 PE** وVB6 native/OCX وRizin وCutter وGDB وFrida الاختيارية، إضافةً إلى استخراج Firmware/Packages دون اتصال (Apple Image4, Qualcomm MBN, UBI, DTBO, Python wheel `RECORD`, Amiga Hunk, Linux `romfs`, 8051, ARM M-profile, RISC-V `ilp32f`, `.pkg`, `.deb`, `.vsix`, OCI, ISO 9660, UnityFS LZMA)، فحص YARA، سجلات Kubernetes/auditd/systemd، تطبيقات الويب وElectron (`structure-only` وExpo Router ومحاكاة Supabase/PostgREST ومقارنة مناطق لقطات الشاشة)، تطبيقات Android (`jadx-headless-mcp` / ADB / APKTool / JEB)، و`mitmdump` وحزم PCAP.

### 3. Exa Search (`v3.7.0`)
محرك بحث واسترجاع محتوى عبر **Remote Streamable HTTP (`https://mcp.exa.ai/mcp`)** بلا تثبيت npm محلي (**4 أدوات**: `web_search_exa`, `web_fetch_exa`, `agent_run`, `agent_run_status` و5 مهارات متزامنة مع `exa-labs/agent-skills@v2026.12.23`). يدعم المصادقة عبر OAuth أو `EXA_API_KEY` مع التحقق التلقائي من صلاحية المفتاح عبر `POST https://api.exa.ai/contents {}` بتكلفة `$0.00` قبل الحقن.

### 4. Serena Code Agent (`v2.1.0`)
وكيل الملاحة الدلالية للأكواد (**30 أداة MCP**، رخصة `GPL-3.0-or-later`). يُثبّت مباشرة من PyPI عبر `uv tool install serena-agent` ويُشغّل عبر الملف التنفيذي `serena` مباشرة دون استنساخ Git أو غلاف `uvx`.

### 5. Context7 (`v4.9.20`)
أداة جلب التوثيقات الرسمية المحدثة للمكتبات والأطر البرمجية عبر **Remote Streamable HTTP (`https://mcp.context7.com/mcp`)** بلا تثبيت npm (**أداتان MCP**: `resolve-library-id` و`query-docs` مع دعم معامل `version`). يعمل افتراضياً عبر تسجيل دخول OAuth المباشر في Antigravity (`Sign in`) لربط اشتراكك تلقائياً، مع دعم مفتاح `ctx7sk-...` الاختياري عند الحاجة.

### 6. Telegram Bot API (`v21.0.0`)
منظومة **Telegram Bot API** المحلية الشاملة بمعمارية **MCP `2025-11-25`** بـ **6 شظايا كسولة (Brotli-11)** ومحرك بحث هجين رباعي الطبقات **4-Plane Hybrid RRF (`BM25F + Proximity + Trigram/Damerau + Exact k=60`)** يعمل **بدون إنترنت أو مفاتيح API أو أي تبعيات npm** وبزمن إقلاع **`2 ms`** فقط، ومخرجات **Markdown تحريرية غنية** (مع خيار `format: "json"` / `structuredContent`)، إلى جانب **11 مهارة معزولة** وتوجيه دائم (`rules/AGENTS.md`) ومدقق ثابت متعدد اللغات **`tg_audit.py` (`135` قاعدة)**:
* **15 أداة MCP `2025-11-25` (`69` Resource + `6` قوالب URI + `16` Prompts + `completion/complete`):** `resolve_telegram_topic` و`query_telegram_docs` (`68` مرجعاً شاملة `10` توثيقات رسمية حرفية من `core.telegram.org`)، `inspect_telegram_method` (**`194`** دالة Bot API `10.5`)، `inspect_telegram_type` (**`426`** نوعاً رسمياً)، `inspect_telegram_webapp` (**`34`** جدول Mini Apps JS SDK)، `find_telegram_symbol`، `diff_telegram_versions` (**`29`** إصداراً من `7.0` إلى `10.5`)، `get_telegram_recipe` (**`61`** وصفة إنتاجية عامة في `14` فئة)، `lookup_telegram_spec` (**`18`** جدول مواصفات تشمل `group-moderation-and-errors`, `reclamation-and-alerts`, `subscription-isolation`, `meta-factory-specs`, `auth-flows`, `deep-links`, `system-ids-stickers`, `heading-scale`, `serverless-sdk`, `media-limits`, `mtproto-map`)، `validate_telegram_payload` (**`16` وضعاً حتمياً**: `moderation-and-fsm`، `idle-reclamation`، `subscription-isolation`، `meta-factory-capacity`، `phone-e164`، `deep-link`، `rich-html`، `rich-ast`، `widget-html` بضغط RFC 1950 zlib-9، `callback-data`، `utf16-offsets`، `chat-id`، `stars-math`، `factory-budget`، `mtproto-range`، `tgcloud-config`)، `glob/grep/read_telegram_source` (`< 1 ms`)، `audit_telegram_code`، و`get_telegram_evidence`.
* **التنصيب المسبق، سيادة المالك، اشتراكات النجوم وحسابات الأعمال (`telegram-bot-api`):** فصل سجل التدقيق الثابت `installer_id` عن المالك الحقيقي `owner_id` (منع تسرّب بوتات العملاء لقائمة «بوتاتي» للمثبّت ومنع احتفاظ الأدمن المقال بالصلاحية CWE-863)، التنصيب المسبق للعملاء قبل أول `/start` بربط فوري عبر المعرّف الرقمي 64-bit الثابت أو `KeyboardButtonRequestUsers`/`UsersShared` أو MTProto مع الربط التلقائي الصفري عند أول دخول وتتبع الحظر بـ `my_chat_member` وروابط `/start` المحمية بـ `1–64` حرفاً، Managed Bots (`PreparedKeyboardButton`)، اشتراكات النجوم المتكررة (`subscription_period: 2592000` وسقف `10000` نجمة)، وصلاحيات `BusinessBotRights`.
* **إدارة المجموعات، FSM، الأخطاء والنشر الآمن (`telegram-bot-api`):** عزل حالات الـ FSM بمفتاح `(factory_id, bot_id, chat_id, user_id)` والتسلسل لكل مستخدم، الترقيم الخالي من الحالة بـ `64B`، مواضيع المنتديات في المجموعات والخاص (`message_thread_id`) و`sendPaidMedia` (`1..25000` نجمة)، حماية المجموعات ومضاد التفليش والوضع الليلي وفخاخ الإشراف (`until_date < 30s`، `only_if_banned: true`، `use_independent_chat_permissions: true`، تجزئة `deleteMessages` لـ `100` رسالة)، تفعيل `allowed_updates` الصريح، معالجة `409 Conflict` و`migrate_to_chat_id` وتقسيم HTML الآمن تحت `4096` حرفاً، والإغلاق المتدرج بـ `SIGTERM` واختبارات بيئة Telegram Test DC الرسمية.
* **منصة «مصنع المصانع»، العزل رباعي الطبقات، التنبيهات وتنظيف البوتات الخاملة لـ 10 أيام (`telegram-meta-factory-platform`):** المرجع الكامل لبناء SaaS متعدد الطبقات (`Meta-Factory → Tenant Factories → Sub-Bots → Chats`): فصل طبقات الاشتراك الأربع، خط أنابيب تنبيهات الاشتراك المعزول (T-24h ← فترة السماح 72h ← الانتهاء النهائي بتوكن المصنع الأب وأزرار التجديد ومعالجة `403` دون حلقات لانهائية + حارس انتهاء المصانع B2B كل 30s)، محرك تنظيف البوتات المجانية الخاملة لمدة **10 أيام** (تجميع النشاط في الذاكرة كل 60s وتفريغ دفعي بـ `BEGIN IMMEDIATE`، فهرس `idx_factory_tenants_idle` بلا فتح أي قاعدة خاملة، إنذار اليوم 8 ثم اليوم 9 ثم حاجز التحقق الرباعي في اليوم 10 مع استثناء البوتات المدفوعة وبفترة السماح وتوجيه الإنذار بتوكن المصنع الأب)، ومشرفو التشغيل (حوكمة `ResourceGovernor` ثنائية المسار، ميزانية LRU ديناميكية عبر `MemAvailable` + `RLIMIT_NOFILE`، تسييج تحديثات الـ Webhook بعد التفعيل، بصمة التعديل `edit_fingerprint`، وتنظيف المجلدات اليتيمة بأمان) إلى جانب `VACUUM INTO`/Litestream وتدوير `KEK`/`DEK`.
* **إدارة جلسات MTProto والمصادقة بـ QR والهاتف والمكالمات الصوتية (`telegram-mtproto-auth-and-voice-calls`):** بصمة `initConnection` المستقرة (`Samsung Galaxy S24`) وقفل ملف `.session` الأحادي لمنع `AUTH_KEY_DUPLICATED`، تسجيل الدخول بـ QR (`exportLoginToken` -> `MigrateTo` -> `importLoginToken` + معالجة `SESSION_PASSWORD_NEEDED` بـ SRP-6a في الحالتين)، تطبيع أرقام الهواتف المحلية (`077`/`078` العراق مقابل الأردن، مصر، السعودية، الإمارات، بريطانيا، روسيا، والأرقام العربية/الفارسية مع استثناء الصفر لإيطاليا وغيرها وFragment `+888`)، معالجة `SentCodeTypeFirebaseSms` و`SentCodePaymentRequired`، المكالمات الجماعية وبث RTMP وStream Mode، والاسترجاع الذكي التلقائي لحظر المساعد عبر `getChatMember` + `unbanChatMember`.
* **تسجيل الدخول الرسمي OIDC وGateway API والروابط والملصقات ومعرّفات النظام (`telegram-login-gateway-links-and-stickers`):** بروتوكول "Log In With Telegram" الرسمي عبر `oauth.telegram.org` (PKCE `S256` وJWKS وإصلاح `COOP: same-origin-allow-popups` وشرط `EdDSA` والتمييز الحاسم بين `SHA256(token)` و`WebAppData` HMAC)، بوابة Telegram Gateway API (`$0.01`/رمز، استرداد تلقائي ضمن `ttl` `30..3600s` وتوثيق Webhook)، الدليل الكامل للروابط العميقة (`26` نطاقاً فرعياً محجوزاً ومنع `-100` داخل `t.me/c/`)، مواصفات الملصقات والإيموجي المخصص (`.TGS` و`.WEBM` VP9 بلا صوت و`100x100` و`needs_repainting`)، برامج الإحالة `StarRef` وبيئة الاختبار `/test/`، وحماية معرّفات النظام (`777000`/`1087968824`/`136817688`) و`sender_chat` وفخ `ChatMemberRestricted.is_member` والهجرة الذرية `migrate_to_chat_id`.
* **Telegram Serverless (`tgcloud`) وManaged Bots ومنصة الـ AI (`telegram-serverless-and-managed-bots`):** التوثيق الرسمي الكامل لـ `tgcloud` (V8، SQLite بلا FKs، `cache`/`kv` `64 KB`، `tasks.enqueue` بثواني Unix حتى `24h`، cron UTC، `app<id>.tgcloud.ai` و`endpoints/`)، وCloudflare Workers `ctx.waitUntil`، وManaged Bots (`getManagedBotToken`, `replaceManagedBotToken`, `setMySettings`, `BotFullInfo`)، والبث المتدفق للـ AI (`can_stop`)، وGuest Mode وGuard Bots وChecklists.
* **كاش الوسائط `file_id` والبث الصفري بلا قرص ومصانع البوتات وRich UI (`telegram-media-caching-and-streaming`, `telegram-rich-ui-and-buttons`, `telegram-bot-factory-hyperscale`, `telegram-floodwait-and-webhooks`, `telegram-widgets-stars-and-miniapps`):** مصفوفة `file_id` وتجديد التوكن مقابل تبديل البوت، قناة الكاش المشتركة + `copyMessage`، البث الصفري `127.0.0.1:0` HTTP `206` عبر `upload.getFile` (`512 KiB`, `FILE_MIGRATE 303`, `FILE_REFERENCE_EXPIRED`)، مقاسات `h1`–`h6` وأنماط الأزرار الثلاثة والتحديث الحي، مصانع البوتات متعددة اللغات بعزل سيادي سداسي، استجابة `429` صفرية القيود الوهمية + دمج لوحات `0ms` و`#636`، ودجات Layer 233 (`4KB` zlib-9)، مدفوعات Stars الذرية، ومصادقة Mini App بـ Ed25519.

### 7. Rust Production Suite (`v5.6.0` — Edition 2024 / Rust 1.85–1.101.0)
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

### 8. Go Production Suite (`v4.0.0` — Go 1.24–1.27+)
حزمة هندسة الأنظمة الإنتاجية بلغة **Go (Golang)** على مستوى شركات الإنتاج العملاقة، مبنية على توجيه دائم (`rules/AGENTS.md`) و**8 مهارات معزولة** مدعومة بـ **32 دليلاً مرجعياً موثقاً بـ Exa** وأداتين محليتين (`go_audit.py` بـ **55 قاعدة فحص ثابت** + `go_config_gen.py`):
* `go-production-core`: عقد **Go 1.24–1.27** (Generic Methods، **`encoding/json/v2` و`jsontext`**، `new(expr)`، `errors.AsType[T]`، Swiss Tables، ومحديثات `go fix` 1.27)، أدلة Uber/Google، `golangci-lint v2`، و`govulncheck`.
* `go-concurrency-and-context`: `context.Context`، `sync.WaitGroup.Go`، `errgroup.SetLimit`، `signal.NotifyContext`، وبروفايل **`goroutineleak` (Go 1.27 GA)** و`goleak`.
* `go-networking-and-protocols`: `net.KeepAliveConfig` + `TCP_USER_TIMEOUT`، `http.HTTP2Config`/`Protocols`، `quic-go` HTTP/3، **gRPC** و**ConnectRPC**، **WebSockets** (`coder/websocket` مقابل `gobwas/ws` 1M-conn)، وميزانيات SRE و**Transactional Outbox**.
* `go-architecture-and-clean-code`: **Modular Monolith** (`cmd/`, `internal/app`, `internal/<domain>/internal/`)، **Functional Core / Imperative Shell**، فرض الحدود بـ **`depguard`** و`go list -deps` و`ADRs`.
* `go-http-and-security`: تحصين `http.Server`، **`http.CrossOriginProtection`**، دفاع **SSRF** عبر `Dialer.Control`، عزل **`os.Root`**، عزل **Linux `go-landlock` (`V11`)**، وحدات **`systemd` (`Type=notify`/`WatchdogSec`/cgroup v2 `GOMEMLIMIT`)**، **Post-Quantum TLS `X25519MLKEM768` + FIPS 140-3**، وعشوائية عنوان Heap في Go 1.26.
* `go-performance-and-gc`: **Green Tea GC**، `GOMAXPROCS` الواعي بالحاويات، **False Sharing (`cpu.CacheLinePad`)**، **`runtime/metrics`** بلا STW، BCE، `unique`/`weak`، و`FlightRecorder`.
* `go-data-and-storage`: **SQLite WAL** المزدوج، **PostgreSQL `pgx/v5`** (`pgx.Batch`/`CopyFrom`/`SKIP LOCKED`)، **ترحيلات Expand-Contract بلا توقف (`lock_timeout`, `CREATE INDEX CONCURRENTLY`, `NOT VALID`)**، **`singleflight`**، **Redis `go-redis/v9`**، و**Kafka (`twmb/franz-go`) + NATS JetStream (`PullConsumer`)**.
* `go-testing-and-observability`: **`testing/synctest`** + `httptest`، **`testcontainers-go`**، `iotest`/fault chaos، **حارس Profiling الخماسي المقود بالأعراض (`FlightRecorder` + heap + `goroutineleak`)**، وسم **`runtime/pprof.Do`** وأمان طباعة الوسوم في Traceback بـ Go 1.27، و**`log/slog`** وOTEL.

### 9. Apple Design (`v9.6.0`)
منظومة **Apple Design** الكاملة بمعمارية **MCP `2025-11-25`** و**7 شظايا كسولة (`1.98 MB` Brotli-11)** ومحرك بحث هجين رباعي الطبقات **4-Plane Hybrid RRF (`BM25F + Positional Proximity + Character Trigram/Damerau-Levenshtein + Exact Symbol/Hex k=60`)** يعمل **بدون إنترنت أو مفاتيح API أو أي تبعيات npm** وبزمن إقلاع **`3–4 ms`** فقط ومخرجات **Markdown تحريرية غنية بالجداول والأكواد الجاهزة** (مع قناة `format: "json"` / `structuredContent` اختيارية) و`0` unknowns من **`221` سجل REA** عبر **`110` ثنائيات ARM64e (`2,186,037` دالة موثّقة)**:
* **15 أداة MCP `2025-11-25` (`41` Resource + `6` قوالب URI + `10` Prompts + `completion/complete`):** `resolve_apple_topic` (`40` مرجعاً أساسياً `/apple/*`)، `query_apple_docs` (`6,000` توكن افتراضياً حتى `16,000` مع ربط تلقائي بالوصفات والكلاسات والشيدرات)، **`inspect_apple_class`** (تفريغ مباشر لـ **`5,986` كلاس ObjC بـ `106,173` دالة و`40,680` ivar بإزاحات البايتات** و**`4,426` بنية Swift5 `__swift5_fieldmd`**)، `glob_apple_source` (`383` ملفاً في `<1 ms`)، `grep_apple_source` و`read_apple_source` (`194` شيدر AIR 2.9 `.ll` و`96` ملف تفكيك ARM64e `.asm` و`34` حافة أجهزة iPhone `BoundingPathData`)، `find_apple_symbol`، `diff_apple_versions`، `get_apple_recipe` (**`532` وصفة ثنائية** تشمل `Weather.app` "Parasol" و`WeatherMaps` annotations/scrubber/scales و`MapKit` Liquid Glass controls وعداد الضغط وبوصلة الرياح 108/168 شرطة وطيف Beaufort الـ 13 لوناً وWebKit/Safari 120 Hz وUIKit Curve 7 وSwiftUI و`_UIFluidSlider` و`CAHighFrameRateReason` و`SpringBoardHome` بـ 40 كلاس وWeatherCore وDock/SkyLight وUIKeyboard وCharts وRealityKit 3DGS وwatchOS وWallet وApple Intelligence)، `get_apple_shader` (`19` شيدر 1:1 + `4,100` AIR مفكّك الثوابت العشرية IEEE-754 عبر `79` `.metallib` + `194` `.ll` كامل)، `lookup_apple_asset` (`10,398` SF Symbols و`838` لوناً فريداً عبر `44` فهرساً على أنظمة Apple الخمسة)، `compute_apple_math` (**`14` وضعاً حسابياً دقيقاً**: `snell`، `vrr-velocity`، `dock-genie`، `fluid-curve` مع مولّد CSS `linear()` 120 Hz وحسم `allowsOverdamping=NO @ 0x1842fa650`، `scroll-paging`، `rubber-band`، `dynamic-island`، `spring-presets` بـ **`45` زنبركاً**، `holographic-foil`، `pip-stash`، `concentric`، `momentum`، `ycc-matrix`، `contrast`)، `export_apple_tokens` (`W3C DTCG 2025.10`/`CSS`/`Tailwind v4`/`SwiftUI`)، `audit_apple_glass` (`30` قاعدة)، و`get_apple_evidence`.
* **8 مهارات معزولة (`skills/`) + توجيه دائم (`rules/AGENTS.md`) + مدقق `scripts/apple_audit.py` (`30` قاعدة `AD01`–`AD30`):** تغطي بصريات Snell/Fresnel/13-tap/CASDF/CoreMaterial3D، فيزياء `_UIFlexInteraction` و`ScrollPocket v8`، سلاسة النظام الكاملة (ProMotion VRR + WebKit 120 Hz + UIKit Curve 7 + SwiftUI + `_UIFluidSlider` + `SpringBoardHome` + Dynamic Island + Photos + Now Playing + Notes)، الإبداعات البصرية (Wallet Foil + Apple Intelligence/Siri + Lift Subject + Activity Rings + State of Mind + PiP/Maps 3D)، الأنظمة المتخصصة (macOS Dock Genie/SkyLight + UIKeyboard + SwiftUI Charts + RealityKit 3DGS + watchOS)، طقس `WeatherUI VFX136`، والخطوط العربية `SF Arabic` ومعايير الوصول.

### 10. SAQL 3D Stores — صَقْل (`v1.0.0`)
حزمة بناء متاجر وواجهات المنتجات ثلاثية الأبعاد المبنية على **[Pythonation/saql-3d-stores](https://github.com/Pythonation/saql-3d-stores)** (MIT)، مع التزام كامل بتصيير **C++17 إجرائي حصري** لكل المشاهد والصور والبدائل ومشاركة الشبكة نفسها في **WebGL 2** دون أي أدوات توليد صور:
* `saql`: المنهجية الكاملة للمشاهد والمتاجر ثلاثية الأبعاد (حظر توليد الصور، التكوين البصري، حركة الكشف التفاعلية، التحكم بالفأرة واللمس ولوحة المفاتيح، السلة المتكاملة، ربط المحرّك في `references/engine-and-verification.md`، ودليل الصقل `references/studio-polish.md`) مع أداة تهيئة المشاريع `scripts/saql_init.py` وحزمة المحرّك الكاملة (`engine/saql.hpp`, `engine/render.cpp`, `engine/viewer.js`, `build.py`, `native.py`, `audit.py`, `verify.py`, و`example/`).
* `saql-studio-polish`: جولة الصقل البصري للمرحلة الثانية (فحص الشكل المحايد، إضاءة الاستوديو ثلاثية النقاط، مصفوفة معايرة خامات PBR، ظلال التلامس، استمرارية الحركة، وميزانية إطارات `60fps / 16.7ms` و`30fps / 33.3ms`).
* `rules/AGENTS.md`: توجيه معزول مخصّص حصراً لمشاريع SAQL لفرض التصيير البرمجي وبوابة التحقق `build.py` + `audit.py` + `verify.py` دون التأثير على المهام غير المتعلقة بـ SAQL.

### 11. Unslop (`v1.0.0`)
حزمة مراجعة وإعادة تصميم الواجهات المصنوعة بالذكاء الاصطناعي (Vibecoded / AI-slop UI) المبنية على **[heydamir/unslop](https://github.com/heydamir/unslop)** من إعداد **Damir Sokolovsky (`@heydamir`)** تحت رخصة **CC BY 4.0**:
* `unslop`: منهجية **9 مراحل Redline** (Spacing → Color → Icons → Copy → Type → Layout → Details → Visuals → Motion) تبدأ بالتدقيق وتحديد الاتجاه (**Direction**) قبل أي تعديل، مدعومة بـ **7 مراجع تقنية** (`signs.md`, `tokens.md`, `rtl.md`, `cjk.md`, `visuals.md`, `effects.md`, `refs.md`)، و**5 مراجع بصرية WebP**، و**4 سكربتات Node.js ESM** (`snapshot.mjs` لالتقاط الروابط الحية، و`story.mjs` + `story-path.mjs` + `story-letters.mjs` لتصيير فيديو التحوّل بالقياسات الحمراء الحية)، و**3 أمثلة تطبيقية** (`examples/dashboard.html`, `hero.html`, `store.html`).
* `rules/AGENTS.md`: توجيه معزول لمهام `/unslop` يفرض نقطة التحقق للاتجاه وترتيب المراحل وأولوية قواعد RTL/CJK وحفظ نسب الرخصة CC BY 4.0.

---

## 3. نظام عزل وحماية المفاتيح (`~/.gemini/config/antigravity-plugins.keys.json`)

تعتمد الحزمة على خزنة مفاتيح خارجية دائمة (`~/.gemini/config/antigravity-plugins.keys.json`) معزولة تماماً عن Git، مع دعم `keys/keys.json` أو تمرير المفاتيح مباشرة من سطر الأوامر، وبدون أي ملف `auth.json` متعارض:

```json
{
  "CONTEXT7_API_KEY": "",
  "EXA_API_KEY": ""
}
```

- المفاتيح اختيارية بالكامل؛ تعمل إضافات Apple Design و Frontend Taste و Telegram Bot API و REA و Serena و Rust و Go و SAQL و Unslop محلياً بدون أي مفاتيح، ويعمل Context7 تلقائياً سواء بمفتاح `ctx7sk-...` أو مجهولاً.
- يفحص المحرك صلاحية كل مفتاح قبل حقنه (`POST https://api.exa.ai/contents {}` بتكلفة `$0.00` لـ Exa، والتحقق من بادئة وصلاحية `ctx7sk-...` لـ Context7)؛ ولا يُحقن أي مفتاح مرفوض (`401`) أبداً في `mcp_config.json`.
- يمكن تحديث أي مفتاح بأمر واحد:
  - Windows: `.\update.ps1 -ExaKey YOUR_EXA_KEY -Context7Key ctx7sk-...`
  - Linux / macOS: `./update.sh --exa-key YOUR_EXA_KEY --context7-key ctx7sk-...`

---

## 4. دليل التثبيت (Installation Guide)

### على نظام Windows (طريقتان)

#### الطريقة الأولى: التشغيل بنقرة واحدة (موصى بها)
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

## 5. دليل التحديث (Update Guide)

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

يقوم محرك التثبيت والتحديث (`scripts/suite-manager.ps1` / `scripts/suite-manager.sh`) بالآتي مع شريط تقدم وجدول ملخص نهائي:
1. **مزامنة Git وإعادة التشغيل الذاتي:** سحب التحديثات بـ `--ff-only` وإعادة تشغيل السكربت تلقائياً إذا تم تحديث المحرك نفسه.
2. **التحقق من المفاتيح (`$0.00`):** فحص المفاتيح وحفظها في الخزنة الخارجية `~/.gemini/config/antigravity-plugins.keys.json` وتجنب حقن أي مفتاح مرفوض.
3. **التنظيف التلقائي:** إزالة أي بقايا قديمة لـ `snyk` أو ملفات `auth.json` المتعارضة.
4. **بيئات التشغيل المعزولة:**
   - **Context7 & Exa:** اتصال مباشر بـ Remote Streamable HTTP بدون تنزيل npm (`0 MB`).
   - **REA:** فحص إصدار npm وتثبيت الإصدار الجديد فقط داخل `~/.gemini/config/runtimes/rea/v<ver>/` مع `--omit=optional` (يوفّر `183 MB` ويمنع أخطاء `EPERM` على Windows؛ يتوفر `-WithFrida` / `--with-frida` عند الحاجة).
   - **Serena:** فحص إصدار PyPI وتثبيت/ترقية `serena-agent` عبر `uv tool` وتشغيل `serena` مباشرة.
5. **نشر ذري بلا فقدان للمفاتيح:** مزامنة جميع الـ 11 بلوقن مع استثناء `mcp_config.json`، ثم كتابة ملفات `mcp_config.json` ذرياً عند التغيير فقط.

### خيارات سطر الأوامر المدعومة
- `-Offline` / `--offline`: تشغيل محلي بدون اتصال بالإنترنت.
- `-Force` / `--force`: إجبار إعادة بناء بيئات REA/Serena.
- `-WithFrida` / `--with-frida`: تضمين مكتبة `frida` الاختيارية (`167 MB`) داخل بيئة REA.
- `-Plain` / `--plain`: إخراج سطري نظيف بدون تحريك شريط التقدم (مفيد للسجلات وCI).
- `-ExaKey <KEY>` / `--exa-key <KEY>` و `-Context7Key <KEY>` / `--context7-key <KEY>`: استخدام مفتاح API ثابت بدلاً من OAuth.
- `-ClearKeys` / `--clear-keys`: مسح المفاتيح الثابتة والعودة إلى تسجيل دخول OAuth (`Sign in`) في Antigravity.

---

## 6. فحص الحالة والتحقق (Health Verification)

بعد اكتمال التثبيت أو التحديث، أعد تشغيل أو تحديث واجهة **Antigravity** عبر اختصار `Ctrl + R`، ثم يمكنك التحقق عبر موجه الأوامر:

```powershell
# فحص عدد مهارات Frontend Taste المنشورة (يجب أن يكون 24)
(Get-ChildItem -Path "$HOME\.gemini\config\plugins\frontend-taste\skills" -Directory).Count

# فحص نظافة النطاق العام (يجب أن يظهر 0 مهارات حرة)
(Get-ChildItem -Path "$HOME\.gemini\config\skills" -ErrorAction SilentlyContinue).Count
```

---

## 7. هيكل مجلدات المشروع (Repository Structure)

```text
├── assets/
│   └── logo.svg                 # الشعار الرسمي للحزمة (Antigravity Split Kinetic Arch)
├── keys/
│   └── keys.json                # ملف المفاتيح المعزولة (فارغ افتراضياً)
├── plugins/
│   ├── apple-design/            # ملحق Apple Design (v9.6.0: 15 أداة MCP 2025-11-25 7-Shard Hybrid-RRF + 110 ثنائيات / 2,186,037 دالة + 40 مرجعاً + 532 وصفة + Weather.app Parasol & WeatherMaps/MapKit + 5,986 ObjC & 4,426 Swift5 + 4,100 AIR / 194 .ll + 14 وضع حساب / 45 زنبركاً + apple_audit.py / 30 قاعدة)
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
│   ├── frontend-taste/          # ملحق هندسة المواقع وSVG والواجهات (v9.6.0 — 25 مهارة + 14-Shard Offline MCP + Taste Hub)
│   │   ├── assets/logo.svg
│   │   ├── mcp/                 # خادم MCP صفري التبعيات (server.mjs + lib/* + vault/*.br + app/hub.html)
│   │   ├── plugin.json
│   │   ├── README.md
│   │   ├── rules/AGENTS.md
│   │   └── skills/              # المهارات الـ 25 المعزولة بالكامل مع الخطوط المحلية وأدوات الفحص
│   ├── rea/                     # ملحق الهندسة العكسية (288 أداة — 7 مهارات — v7.2.0)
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
│   ├── saql/                    # ملحق SAQL 3D Stores — صَقْل (v1.0.0: مهارتان + توجيه معزول + محرّك C++17/WebGL 2 + أداة saql_init.py)
│   │   ├── assets/logo.svg
│   │   ├── LICENSE
│   │   ├── plugin.json
│   │   ├── README.md
│   │   ├── rules/AGENTS.md
│   │   └── skills/              # saql (مع scripts/saql_init.py + template/ + references/) و saql-studio-polish
│   ├── serena/                  # ملحق التنقل الدلالي للأكواد (LSP — Direct CLI via uv tool)
│   ├── telegram-bot-api/        # ملحق Telegram Bot API (v21.0.0: 15 أداة MCP 2025-11-25 6-Shard Hybrid-RRF + 194 دالة & 426 نوعاً & 34 جدول WebApps & 29 Changelog + 68 مرجعاً + 64 وصفة + 18 جدول مواصفات + 11 مهارة + 16 وضع validate + tg_audit.py / 139 قاعدة)
│   │   ├── assets/logo.svg
│   │   ├── mcp/                 # خادم MCP صفري التبعيات (server.mjs + lib/* + vault/*.br)
│   │   ├── mcp_config.json
│   │   ├── plugin.json
│   │   ├── README.md
│   │   ├── rules/AGENTS.md
│   │   └── skills/              # 11 مهارة معزولة
│   └── unslop/                  # ملحق Unslop (v1.0.0 — CC BY 4.0 by @heydamir: 9 مراحل Redline + RTL/CJK + snapshot.mjs/story.mjs + 5 مراجع WebP + 3 أمثلة)
│       ├── assets/logo.svg
│       ├── CITATION.cff
│       ├── examples/            # dashboard.html, hero.html, store.html + assets/blob.webp
│       ├── LICENSE
│       ├── plugin.json
│       ├── README.md
│       ├── rules/AGENTS.md
│       └── skills/unslop/       # SKILL.md + 7 مراجع + 5 صور refs/*.webp + 4 سكربتات ESM
├── scripts/
│   ├── suite-manager.ps1        # محرك التثبيت والتحديث (Windows)
│   └── suite-manager.sh         # محرك التثبيت والتحديث (Linux/macOS)
├── install.bat                  # مشغّل التثبيت لنظام Windows
├── install.ps1                  # سكربت التثبيت لـ PowerShell
├── install.sh                   # سكربت التثبيت لـ Linux و macOS
├── update.bat                   # مشغّل التحديث لنظام Windows
├── update.ps1                   # سكربت التحديث لـ PowerShell
├── update.sh                    # سكربت التحديث لـ Linux و macOS
└── README.md                    # هذا التوثيق الرسمي
```

---

<p align="center">
  <sub>صُممت هذه الحزمة وفق أعلى معايير هندسة البرمجيات والنقاء الإمبيريقي لبيئة Google Antigravity.</sub>
</p>
