<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="SAQL 3D Stores Logo" />
</p>

# SAQL 3D Stores — صَقْل (`v1.0.0`)

إضافة Antigravity متكاملة مبنية على مشروع **[Pythonation/saql-3d-stores](https://github.com/Pythonation/saql-3d-stores)** (برخصة MIT) لبناء متاجر وواجهات منتجات ثلاثية الأبعاد بتصيير **C++17 برمجي إجرائي حصراً** وعرض تفاعلي حي عبر **WebGL 2**، دون أي اعتماد على أدوات أو نماذج توليد الصور أو الصور الجاهزة في أي مرحلة.

## محتويات البلوقن (What's Included)

- **التوجيه المعزول (`rules/AGENTS.md`):** يفرض قواعد SAQL الصارمة داخل مشاريع المتاجر والمشاهد ثلاثية الأبعاد (تصيير C++17 حصري، منع توليد/استيراد الصور، وحدة الشبكة بين المصيّر وWebGL 2، وبوابة التحقق `build.py` + `audit.py` + `verify.py`) دون التأثير على المهام غير المتعلقة بـ SAQL.
- **مهارتان معزولتان بتحميل تدريجي (`skills/`):**
  1. `saql` — المنهجية الكاملة لتصميم وبناء المتاجر والمشاهد ثلاثية الأبعاد: حظر توليد الصور، التكوين البصري، حركة الكشف التفاعلية، التحكم بالفأرة واللمس ولوحة المفاتيح، السلة المتكاملة، ربط المحرّك (`references/engine-and-verification.md`)، ودليل الصقل (`references/studio-polish.md`).
  2. `saql-studio-polish` — مهارة مركّزة لجولة الصقل البصري للمرحلة الثانية: فحص الشكل بمادة رمادية محايدة، إضاءة الاستوديو الثلاثية، مصفوفة معايرة خامات PBR (معدن، زجاج، سائل، قماش، ورق، مخبوزات، صوص)، استمرارية الحركة، وميزانية الإطار (`60fps / 16.7ms` و`30fps / 33.3ms`).
- **محرّك SAQL الأصلي المضمّن (`skills/saql/template/`):**
  - `engine/saql.hpp` — واجهة بناء السطوح البارامترية والشبكات ثلاثية الأبعاد في C++17.
  - `engine/render.cpp` — مصيّر برمجي أصلي للإسقاط والحجب والإضاءة والظلال وتنعيم الحواف.
  - `engine/viewer.js` — عارض WebGL 2 حي يستخدم نفس بيانات الشبكة المولّدة (`generated/scene.js`).
  - `build.py` و`native.py` — تجميع `product.cpp`، التحقق من صحة الشبكة والـ normals، وإنتاج `generated/scene.js` و`generated/build.json` وصور PNG الموثّقة بـ SHA-256.
  - `audit.py` — فحص شجرة الموقع للتأكد من مطابقة البصمات وخلوها من أي صور أو بيانات مضمّنة خارج السجل.
  - `verify.py` — اختبار المتصفح الحي على سطح المكتب (`1440`) والهاتف (`390`) وتنفيذ مسار `journey.json`.
  - `example/` — مثال بداية جاهز (`product.cpp`, `views.json`, `index.html`).
- **أداة التهيئة الفورية (`skills/saql/scripts/saql_init.py`):** سكربت Python 3 بدون تبعيات خارجية لتهيئة أي مجلد مشروع جديد بمحرك SAQL وفحص توفر مترجم C++17.

## الاستخدام السريع (Quick CLI Usage)

### 1. تهيئة مشروع SAQL جديد

```powershell
# Windows (PowerShell)
python "$HOME\.gemini\config\plugins\saql\skills\saql\scripts\saql_init.py" .\my-3d-store --with-example
```

```bash
# Linux / macOS
python3 ~/.gemini/config/plugins/saql/skills/saql/scripts/saql_init.py ./my-3d-store --with-example
```

### 2. البناء والفحص داخل مجلد المشروع

```bash
cd my-3d-store
python build.py
python audit.py
python verify.py
```

## المتطلبات التشغيلية (Requirements)

- **Python 3** (لتشغيل `saql_init.py`, `build.py`, `audit.py`, `verify.py`).
- **مترجم C++17** على جهاز little-endian (`g++`, `clang++`, `c++`, `cl` من MSVC، أو `zig`) متاح في `PATH` أو عبر متغير البيئة `CXX`.
- **Playwright + متصفح** (اختياري؛ مطلوب فقط عند تشغيل الاختبار البصري الآلي `verify.py`).

## الترخيص والإسناد (License & Attribution)

- المحرّك الأصلي والمهارة من **[Pythonation/saql-3d-stores](https://github.com/Pythonation/saql-3d-stores)** تحت رخصة **MIT** (انظر [LICENSE](LICENSE)).
- تغليف وتنظيم الإضافة لبيئة Google Antigravity ضمن حزمة `antigravity-plugins`.
