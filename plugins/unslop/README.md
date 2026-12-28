<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Unslop Logo" />
</p>

# Unslop (`v1.0.0`)

إضافة Antigravity متكاملة مبنية على مشروع **[heydamir/unslop](https://github.com/heydamir/unslop)** من إعداد **Damir Sokolovsky ([@heydamir](https://x.com/heydamir) · [heydamir.design/unslop](https://heydamir.design/unslop))** (مرخّصة تحت **CC BY 4.0**)، لتحويل الواجهات المصنوعة بالذكاء الاصطناعي (Vibecoded / AI-slop UI) إلى واجهات مصمّمة بهوية واضحة ومقصودة عبر مراجعة Redline من **9 مراحل متسلسلة**، مع دعم كامل للواجهات العربية/العبرية/الفارسية/الأردية (RTL) ولغات CJK، والتقاط الصفحات الحية، وإنتاج فيديوهات التحوّل التدريجي (Story Video).

## محتويات البلوقن (What's Included)

- **التوجيه المعزول (`rules/AGENTS.md`):** يضبط سير عمل Unslop (التدقيق وتحديد الاتجاه قبل التعديل، ترتيب المراحل التسع، أولوية قواعد RTL/CJK، والصدق في البيانات قبل التعديل) داخل مهام `/unslop` ومراجعة الواجهات فقط.
- **مهارة `unslop` الكاملة (`skills/unslop/`):**
  - `SKILL.md` — المنهجية الكاملة للمراحل التسع: **Spacing → Color → Icons → Copy → Type → Layout → Details → Visuals → Motion** بالإضافة إلى نقطة تحقق **Direction** ومواصفات **Story Video**.
  - **7 مراجع تقنية (`skills/unslop/references/`):**
    - `signs.md` — فهرس علامات الـ AI slop وإصلاح كل منها.
    - `tokens.md` — سلم المسافات (`4px`), تدرجات المحايد (`Graphite`, `Warm`, `Ink`), الخطوط، أنصاف الأقطار المتداخلة، والحركة (`cubic-bezier(0.22, 1, 0.36, 1)`).
    - `rtl.md` — دليل شامل للواجهات العربية والفارسية والأردية والعبرية (`dir="rtl"`, الخصائص المنطقية، `letter-spacing: 0` للعربية، `<bdi dir="ltr">` للأرقام الموقّعة، وخطوط RTL).
    - `cjk.md` — قواعد الخطوط وكسر الأسطر للكورية واليابانية والصينية.
    - `visuals.md` و`effects.md` و`refs.md` — اختيار العنصر البصري، معالجات Glyphs/Halftone/Dither/Duotone، و**5 مراجع بصرية مصمّمة (`references/refs/*.webp`)**.
  - **4 سكربتات Node.js ESM (`skills/unslop/scripts/`):**
    - `snapshot.mjs` — التقاط أي رابط حي أو ملف HTML محلي مع أنماطه وصوره ولقطة مرجعية (`original.live.png`).
    - `story.mjs` (+ `story-path.mjs` و`story-letters.mjs`) — توليد فيديو تحوّل مربع أو عريض (`--wide`) مع خطوط القياس الحمراء الحية وتقطيع آمن للعربية والـ grapheme clusters، أو معاينة حية عبر `--play`.
- **أمثلة تطبيقية جاهزة (`examples/`):** `dashboard.html`, `hero.html`, `store.html` (مع `assets/blob.webp`) لتجربة `/unslop` مباشرة.

## الاستخدام السريع (Quick CLI Usage)

### 1. التقاط صفحة حية أو ملف محلي للمراجعة

```bash
node ~/.gemini/config/plugins/unslop/skills/unslop/scripts/snapshot.mjs https://example.com unslop/original.html --dark
```

### 2. تصيير أو معاينة فيديو التحوّل (Story Video)

```bash
# معاينة حية في المتصفح
node ~/.gemini/config/plugins/unslop/skills/unslop/scripts/story.mjs unslop-story/story.html --play

# تصيير فيديو MP4 مربع (أو --wide لنسبة 16:9)
node ~/.gemini/config/plugins/unslop/skills/unslop/scripts/story.mjs unslop-story/story.html unslop-story.mp4
```

## المتطلبات الاختيارية (Optional Requirements)

- **العمل الأساسي على الأكواد (المراحل الـ 9 والمراجعة):** لا يتطلب أي تبعيات إضافية.
- **التقاط المواقع الحية (`snapshot.mjs`) وفيديو التحوّل (`story.mjs`):** يتطلب **Node.js** + تثبيت **Playwright & Chromium** داخل مجلد المشروع (`npm install -D playwright && npx playwright install chromium`).
- **تصدير ملف MP4 في `story.mjs`:** يتطلب وجود **`ffmpeg`** في `PATH`.

## الترخيص والإسناد (License & Attribution — CC BY 4.0)

- العمل الأصلي من إعداد **Damir Sokolovsky ([@heydamir](https://x.com/heydamir))** — المستودع الرسمي: **[github.com/heydamir/unslop](https://github.com/heydamir/unslop)** · الموقع: **[heydamir.design/unslop](https://heydamir.design/unslop)**.
- مرخّص تحت **[Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE)** (انظر أيضاً [CITATION.cff](CITATION.cff)).
- **تعديلات التغليف لـ Antigravity:** تم الإبقاء على ملفات `skills/unslop/` (بما فيها `SKILL.md`, `references/`, `scripts/`) و`examples/` و`LICENSE` و`CITATION.cff` كما هي من المصدر (commit `86c7e48`)، مع إضافة `plugin.json` و`rules/AGENTS.md` و`assets/logo.svg` وملف `README.md` هذا لتوافق بنية إضافات Google Antigravity.
