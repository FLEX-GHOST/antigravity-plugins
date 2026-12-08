<p align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="Antigravity Plugins Suite Logo" />
</p>

<h1 align="center">Antigravity Plugins Suite</h1>

<p align="center">
  <strong>حزمة إضافات متكاملة لمنصة Google Antigravity</strong><br>
  7 إضافات إنتاجية رسمية &bull; 270+ أداة برمجية &bull; 83 مهارة معزولة وموثّقة &bull; معمارية عزل محكمة
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-Antigravity%202.0%2B-blue?style=flat-square" alt="Antigravity 2.0+" />
  <img src="https://img.shields.io/badge/Plugins-7%20Active-emerald?style=flat-square" alt="7 Plugins" />
  <img src="https://img.shields.io/badge/Skills-83%20Verified-purple?style=flat-square" alt="83 Skills" />
  <img src="https://img.shields.io/badge/SVG%20%26%20UI-Built--in%20Linters-orange?style=flat-square" alt="Built-in Linters" />
  <img src="https://img.shields.io/badge/OS-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey?style=flat-square" alt="Cross Platform" />
</p>

---

## 1. المعمارية العامة للحزمة (Architecture Overview)

صُممت هذه الحزمة لتوفير بيئة عمل متكاملة ذات كفاءة عالية ومحمية بالكامل لبيئة **Google Antigravity**، مع الالتزام الصارم بمبدأين أساسيين:
1. **عزل النطاق العام (Global Scope Hygiene):** جميع المهارات والتوثيقات والقواعد البرمجية محتواة بالكامل داخل مجلد الملحق الخاص بها، مع الحفاظ على نظافة مجلد المهارات العام (`~/.gemini/config/skills/`).
2. **عزل المفاتيح والمسارات (Zero Hardcoding):** لا تحتوي ملفات الإضافات على أي مفاتيح API أو مسارات ثابتة خاصة بجهاز محدد، حيث يتم حقن المفاتيح والمسارات ديناميكياً أثناء التثبيت.

### جدول الملحقات المضمنة

| الملحق | الإصدار | محرك التشغيل | عدد المهارات | عدد الأدوات | نموذج المصادقة | الغرض الأساسي |
|---|---|---|---|---|---|---|
| **Frontend Taste** | `v3.1.0` | Native Directive + CLI Linters | 69 | — | بدون مفاتيح | هندسة المواقع، ثيمات OKLCH و`21st.dev`، SVG، 3D/WebGL، GSAP، CSS 2026 وRTL |
| **REA** | `v6.10.1` | Node.js / REA Core | 5 | 229 | بيئة محلية | الهندسة العكسية الشاملة وتفكيك التطبيقات |
| **Exa Search** | `v2.0.0` | NPX / Exa Server | 5 | 3 | API Key | البحث الدلالي الذكي واستخراج المحتوى |
| **Snyk Security** | `v2.0.0` | Node.js / Snyk CLI | 1 | 15 | Token | فحص الثغرات الأمنية والتبعيات والحاويات |
| **Serena** | `v2.0.0` | UVX / LSP Server | 1 | 25 | بيئة محلية | التنقل الدلالي في الكود وإعادة الهيكلة |
| **Context7** | `v2.0.0` | Node.js / Context7 | 1 | 2 | API Key / حر | جلب التوثيقات البرمجية المحدثة للمكتبات |
| **Telegram Bot API** | `v10.5.1` | Skill Bundle (24 Specs) | 1 | — | بدون مفاتيح | المرجع الشامل لبوتات تيليجرام (7.x–10.5)، الضغط المليوني وFloodWait |

---

## 2. تفصيل الملحقات (Plugins Breakdown)

### 1. Frontend Taste & UI/UX Suite (`v3.1.0`)
الحزمة الشاملة لهندسة المواقع، الشعارات والمخططات المتجهية (SVG)، الفن التوليدي، 3D/WebGL، الحركة، اختبارات الجودة، والمعمارية النظيفة. تضم **69 مهارة معزولة ومحدّثة** من مستودعاتها الرسمية ومن استخراج مباشر من `21st.dev` مع أدوات فحص وتصدير ورندر وبحث محلية جاهزة (`theme_vault.py` لـ 17 ثيم OKLCH + 11 مكتبة أيقونات + 122 خطًا، `svg-lint.mjs`، `icon_lint.py`، `svg_cli.py` برندر Chrome تلقائي، `svg_audit.py`، `search.py` لـ 40 ملف بيانات، وسكربتات `impeccable` و`tasteskill 2.5.1`)، موزّعة على 7 محاور تقنية:

* **الذوق البصري ومكافحة AI Slop (10 مهارات):**  
  `design-taste-frontend` (`v2.5.1`), `design-vault-21st` (ثيمات OKLCH + Liquid Glass + مجلدات 3D + منتجات بالـ hover + Auth UI + 17,579 أيقونة), `impeccable` (`v4.13.1`), `high-end-visual-design`, `frontend-design`, `apple-design`, `emil-design-eng`, `visual-design-foundations`, `theme-factory`, `unslop`.
* **الحركة والفيزياء وGSAP و3D/WebGL (14 مهارة):**  
  `animate`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `animation-vocabulary`, `animation-performance`, `choreograph`, `gestures`, `ask-sonner`, `gsap-core`, `gsap-react`, `gsap-scrolltrigger`, `gsap-plugins`, `threejs-webgl` (تدمج 13 دليلاً لـ Three.js / R3F / GLSL).
* **الـ SVG والمخططات والهوية والفن التوليدي (12 مهارة):**  
  `logo-design`, `svg-logo-designer`, `svg-icon-generator` (Lucide 24×24 + SVGO + `icon_lint.py`), `svg-precision-skill`, `svg-diagram` (مدقق `svg-lint.mjs` بـ 12 فحصاً), `svg-animations`, `thesvg`, `brandkit`, `brand-guidelines`, `banner-design`, `canvas-design` (مع الخطوط المضمّنة), `algorithmic-art`.
* **React 19 وVercel وCSS 2026 والوسائط وRTL العربي (5 مهارات):**  
  `vercel-react-best-practices`, `vercel-react-view-transitions`, `vercel-optimize`, `composition-patterns`, `modern-css-and-media` (Baseline 2024–2026 + AVIF/WebP + Favicon + W3C Arabic RTL).
* **أنظمة الواجهات وبناء التطبيقات (8 مهارات):**  
  `ui-ux-pro-max` (40 قاعدة بيانات + `search.py`), `frontend-ui-engineering`, `shadcn`, `tailwind-design-system`, `pick-ui-library`, `prototype`, `web-artifacts-builder`, `design-mobile-apps`.
* **الأداء وإمكانية الوصول والـ SEO واختبار المتصفح (10 مهارات):**  
  `core-web-vitals`, `performance`, `fix-layout-shift`, `accessibility`, `seo`, `best-practices`, `web-quality-audit`, `web-design-guidelines`, `break-ui`, `webapp-testing` (Playwright).
* **حوكمة الأكواد والمعمارية الموديلار (10 مهارات):**  
  `anti-sycophancy`, `deslop`, `verification-before-completion`, `simplify`, `grill-me`, `executing-plans`, `improve-codebase-architecture`, `guarding-architecture`, `architecture-patterns`, `api-and-interface-design`.

### 2. REA — Reverse Engineer Anything (`v6.10.1`)
منظومة الهندسة العكسية الاحترافية. تدعم تفكيك وتحليل ملفات الـ Native الثنائية (PE, ELF, Mach-O)، تطبيقات الويب و Electron، تطبيقات Android عبر ADB و APKTool، حزم الشبكات (PCAP)، ودعم Frida و Rizin و GDB.

### 3. Exa Search (`v2.0.0`)
محرك استرجاع المعلومات الدلالي عالي الدقة. يقوم بالبحث في صفحات الويب الحقيقية واستخراج النصوص المنظفة واسترجاع أحدث التطورات التقنية وتوليد قوائم الشركات وتتبع الأخبار.

### 4. Snyk Security (`v2.0.0`)
أداة الفحص الأمني الصارم للكود المصدري والحاويات (Docker) وملفات البنية التحتية ككود (IaC) وقوائم التبعيات البرمجية (SCA/SBOM)، مع فحص تسريب المفاتيح السرية (Secret Scan).

### 5. Serena Code Agent (`v2.0.0`)
وكيل الملاحة الدلالية الذكي للأكواد. يتكامل مباشرة مع خوادم بروتوكول اللغة (LSP) لتتبع استدعاءات الدوال، استعراض شجرة الرموز (AST)، وإعادة تسمية وتعديل الدوال بدقة جراحية على مستوى المشروع.

### 6. Context7 (`v2.0.0`)
أداة استدعاء التوثيقات الرسمية المحدثة للمكتبات والأطر البرمجية (React, Next.js, Supabase, Tailwind) لمنع الاعتماد على توثيقات قديمة أو واجهات ملغاة.

### 7. Telegram Bot API (`v10.5.1`)
المرجع الهندسي الشامل لتطوير بوتات تيليجرام (**Bot API 7.x – 10.5** و **MTProto Layer 233**). يضم مهارة معزولة بنمط Progressive Disclosure مدعومة بـ **24 دليلاً مرجعياً متخصصاً** تغطي معمارية الضغط العالي المليوني ومعالجة `FloodWait` / `429` الموزعة (Redis Lua GCRA، `NetQueryDelayer`، أخطاء النقل `-429`، البث المدفوع وفق قانون Little، وتقسيم السيرفر المحلي `--filter`)، إضافةً إلى `setMySettings` وتقسيم `BotFullInfo`، روابط الدعوة الجماعية `t.me/botinvite/`، الرسائل الغنية (`sendRichMessage`)، مسودات البث للذكاء الاصطناعي، الـ Carousels (حتى 50 وسائط)، نجوم تيليجرام (`XTR`) وأنواع محفظة TON، سمات مشاركة الدردشة، وضع الأعمال، الـ Mini Apps، وودجات `messageMediaWidget`، مع وصفات Rust وPython وTypeScript.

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

- المفاتيح اختيارية بالكامل؛ تعمل إضافات REA و Serena و Frontend Taste و Telegram Bot API محلياً بالكامل دون الحاجة لأي مفتاح خارجي.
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
│   ├── context7/                # ملحق جلب التوثيقات المحدثة
│   ├── exa/                     # ملحق البحث الدلالي الذكي
│   ├── frontend-taste/          # ملحق هندسة المواقع وSVG والواجهات (69 مهارة)
│   │   ├── assets/logo.svg
│   │   ├── plugin.json
│   │   ├── README.md
│   │   ├── rules/AGENTS.md
│   │   └── skills/              # المهارات الـ 69 المعزولة بالكامل مع أدوات الفحص
│   ├── rea/                     # ملحق الهندسة العكسية (229 أداة)
│   ├── serena/                  # ملحق التنقل الدلالي للأكواد (LSP)
│   ├── snyk/                    # ملحق الفحص والحماية الأمنية
│   └── telegram-bot-api/        # ملحق المرجع الشامل لـ Telegram Bot API (24 دليلاً)
│       ├── assets/logo.svg
│       ├── plugin.json
│       ├── README.md
│       └── skills/telegram-bot-api/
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
