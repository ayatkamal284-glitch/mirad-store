# تقرير تهيئة Vercel + Neon Postgres + Vercel Blob

- **المشروع:** مِيرَاد — متجر Next.js عربي RTL
- **الهدف:** الانتقال من التصدير الثابت (`output: "export"` + localStorage) إلى تطبيق Next.js ديناميكي متكامل على Vercel مع قاعدة Neon Postgres وتخزين Vercel Blob، دون فقدان وظائف المراحل 1–6.
- **التاريخ:** 14 ديسمبر 2026
- **مسار المشروع:** `D:\mirad-store`
- **النتيجة:** ✅ `npm run check` و`npm run build` ناجحان — 38 صفحة + 21 مسار API.

---

## 1) الملخص التنفيذي

أُزيل التصدير الثابت نهائياً، وأصبح المشروع تطبيق Next.js App Router ديناميكياً
يعمل على Vercel. أُضيفت طبقة بيانات Neon Postgres (اتصال مؤجَّل لا ينهار عند غياب
المتغيرات)، و21 مسار API محمي بجلسات خادم حقيقية، وتخزين Vercel Blob لصور
المنتجات والبانرات وإيصالات الدفع بحد 5MB.

الواجهة تحتفظ بذاكرة localStorage كطبقة عرض/احتياط آمنة: عند وجود قاعدة البيانات
تسحب `StoreDataSync` بيانات المتجر من `/api/storefront` وتكتبها في نفس مفاتيح
المراحل السابقة، وتُرسل كل عمليات الحفظ إلى الـ API في الخلفية. وعند غياب
المتغيرات (تطوير محلي) يعمل المتجر كما كان تماماً دون أخطاء.

**تحديث لاحق (14 ديسمبر 2026):** بعد ربط المشروع محلياً بـ Vercel وسحب متغيرات
بيئة الإنتاج إلى `.env.local`، نُفِّذ `npm run db:setup` بنجاح على قاعدة Neon
الحقيقية (47 جملة مخطط + 17 جملة بذر)، وتأكدت البيانات. التفاصيل في القسم 13.

---

## 2) تعديلات Next.js وVercel

| الملف | التعديل |
|---|---|
| `next.config.mjs` | إزالة `output: "export"` و`images.unoptimized`، إبقاء `trailingSlash: true`، إضافة `remotePatterns` لصور `*.public.blob.vercel-storage.com`، وإضافة `serverComponentsExternalPackages: ["@vercel/blob"]`. |
| `vercel.json` | إزالة `outputDirectory: "out"` و`framework: null` و`cleanUrls`؛ أصبح `framework: "nextjs"` مع `buildCommand: "npm run build"`. |
| `package.json` | إضافة `@neondatabase/serverless` و`@vercel/blob`، وسكربتات `db:init` / `db:seed` / `db:setup`، مع إبقاء سكربتات D1 القديمة باسم `db:d1:*`. |
| `.env.example` | توثيق `DATABASE_URL` / `POSTGRES_URL` / `DATABASE_URL_UNPOOLED` / `BLOB_READ_WRITE_TOKEN` / `SESSION_SECRET`. |
| `.gitignore` | استثناء `.env.example` من تجاهل `.env*` وإضافة `.vercel/`. |

المتغيرات تُقرأ بالترتيب: `DATABASE_URL` ثم `POSTGRES_URL` ثم
`DATABASE_URL_UNPOOLED` (في `src/lib/db/neon.ts` و`scripts/db-init.mjs`).

---

## 3) قاعدة البيانات — Neon Postgres

### 3.1 الملفات

| الملف | الوصف |
|---|---|
| `db/schema.sql` | **جديد:** مخطط PostgreSQL كامل وقابل لإعادة التشغيل (`CREATE ... IF NOT EXISTS` + `ALTER ... IF NOT EXISTS`). |
| `db/seed-mirad.sql` | **جديد:** نسخة Postgres من البذر، بنفس المنتجات الـ13 والمحافظات الـ27 والتقييمات والمستخدمين، باستخدام `ON CONFLICT` للمفاتيح الطبيعية. |
| `db/schema.sqlite.sql` | النسخة الأصلية لـ Cloudflare D1 محفوظة للمرجعية. |
| `db/seed-mirad.sqlite.sql` | النسخة الأصلية للبذر محفوظة للمرجعية. |

الملفان الأصليان محفوظان حتى لا تُفقد إمكانية النشر على Cloudflare Pages إن احتيج إليها.

### 3.2 الجداول

كل جداول المراحل السابقة: `brands`, `users`, `site_content`, `banners`,
`catalog_items`, `stock_notifications`, `reviews`, `coupons`, `shipping_rates`,
`orders`, `order_items`.

جداول/أعمدة جديدة:
- `admin_sessions` — جلسات لوحة التحكم (تخزّن تجزئة SHA-256 للتوكن فقط).
- `customers` — ملفات العميلات الموحّدة (مفتاح: `brand_id + phone`).
- `page_content` — نصوص الصفحات المحررة من Live Editor.
- `store_settings` — إعدادات المتجر كوثائق JSONB (`store_content`، `payment_settings`، `shipping_settings`).
- `banners.slot / subtitle_ar / alt_ar / auto_play` — نظام البانرات الموحّد (1–10 صور).
- `orders.order_number` + فهرس فريد.
- `reviews.author_name / status / source`.
- `catalog_items.is_deleted` — حذف ناعم يحفظ مراجع الطلبات.

ملاحظات توافق:
- أعلام `0/1` بقيت `SMALLINT` مع `CHECK` كما في العقد القديم، وتُطبَّع إلى boolean في الـ API.
- الأسعار `DOUBLE PRECISION` لتصل إلى JavaScript كأرقام، والتواريخ `TIMESTAMPTZ`.
- كل الاستعلامات في الـ API مُعاملة (`$1`, `$2` …) ضد SQL injection.

### 3.3 تهيئة الجداول والبذر

`scripts/db-init.mjs` يقرأ `.env.local` أو `.env`، يقسّم ملف SQL إلى جمل (مع احترام
النصوص والتعليقات)، وينفذها بالترتيب عبر `@neondatabase/serverless`:

```bash
# بعد ضبط DATABASE_URL (أو POSTGRES_URL) في .env.local
npm run db:init     # db/schema.sql فقط
npm run db:seed     # db/seed-mirad.sql فقط
npm run db:setup    # الاثنان معاً (الموصى به لأول مرة)
```

البذر قابل لإعادة التشغيل: الكتالوج والكوبونات والمحتوى تُحدَّث عبر
`ON CONFLICT`، والمحافظات تُعاد كتابتها، وتقييمات `seed` فقط تُستبدل.
الطلبات والعميلات والحسابات الإدارية وتقييمات العميلات لا تُحذف.
(يُنصح بتشغيله على قاعدة جديدة.)

للتحقق من صحة الملفين بدون بيانات Neon (اختياري):

```bash
npm install --no-save @electric-sql/pglite
node scripts/validate-sql.mjs
```

---

## 4) طبقة البيانات والـ API

`src/lib/db/neon.ts`:
- اتصال مؤجَّل (lazy) — لا يتصل عند الاستيراد.
- `isDatabaseConfigured()` و`dbQuery` / `dbQueryOne` / `dbMutate`.
- `DatabaseNotConfiguredError` يتحول إلى رد **503** عربي واضح بدل انهيار الصفحة.

`src/lib/db/mappers.ts` يحوّل صفوف Postgres إلى أنواع الواجهة القديمة
(`MiradItem`, `StoreReview`, `BannerConfig`, `CouponRule`, `OrderRecord`,
`CustomerProfile`) والعكس، مع قراءة `metadata_json` بأمان.

### مسارات الـ API (21)

| المسار | الطرق | الوصول |
|---|---|---|
| `/api/health` | GET | عام — حالة الربط دون أسرار |
| `/api/auth/login` | POST | عام (بريد مصرّح فقط) |
| `/api/auth/setup` | POST | أول دخول فقط إذا لم تُعيَّن كلمة مرور |
| `/api/auth/logout` | POST | جلسة حالية |
| `/api/auth/session` | GET | جلسة حالية |
| `/api/auth/admins` | GET/POST/PATCH/DELETE | Super Admin |
| `/api/storefront` | GET | عام — بيانات المتجر الفعّالة |
| `/api/admin/bootstrap` | GET | مشرفة مسجلة (الطلبات/العميلات/التقييمات) |
| `/api/admin/catalog` | POST | Super Admin |
| `/api/admin/page-content` | PUT | Super Admin |
| `/api/admin/banners` | PUT | Super Admin |
| `/api/admin/settings` | GET/PUT | Super Admin |
| `/api/admin/coupons` | POST | Super Admin |
| `/api/reviews` | GET/POST | إرسال عام؛ الإدارة Super Admin |
| `/api/orders` | GET/POST | إرسال عام؛ القراءة مشرفة |
| `/api/orders/status` | POST | Super Admin + Moderator |
| `/api/orders/payment-status` | POST | Super Admin + Moderator |
| `/api/customers` | GET/POST | إرسال عام؛ القراءة مشرفة |
| `/api/uploads` | POST | Super Admin |
| `/api/receipts` | POST | عام مع التحقق من رقم الطلب والهاتف |

مع كل مسار إداري: `getServerAdmin()` يقرأ كوكي HttpOnly ويتحقق من الجلسة في قاعدة
البيانات، ثم `hasServerPermission(role, permission)` بنفس خريطة صلاحيات الواجهة
(Super Admin لكل شيء، Moderator للطلبات/العملاء/حالة الطلب فقط).

---

## 5) تخزين الملفات — Vercel Blob

`src/lib/storage/blob.ts`:
- المصادقة عبر `BLOB_READ_WRITE_TOKEN` أو عبر Vercel OIDC عند ربط المتجر بالمشروع (`BLOB_STORE_ID` + `VERCEL_OIDC_TOKEN`)، ثم `put(..., { access: "public", addRandomSuffix: true })`.
- تحقق موحّد: **5MB كحد أقصى**، وصور JPEG/PNG/WebP/GIF/AVIF، والإيصالات تقبل PDF أيضاً.
- أسماء ملفات مُنقّاة، وروابط عامة صالحة للعرض.

`/api/uploads` (Super Admin): رفع صور المنتجات والبانرات عبر `multipart/form-data`.
أُضيف زر رفع ملف إلى نموذج المنتج وإلى مدير البانرات في الواجهة، مع معاينة فورية.

`/api/receipts` (عام): يقبل JSON بـ `data_url` أو `multipart`، يتحقق من الحجم والنوع،
ويتطلب أن يكون رقم الهاتف المرسل مطابقاً لهاتف الطلب (آخر 10 أرقام) لمنع رفع
إيصالات على طلبات الآخرين. بعد الرفع يحدّث `orders.receipt_url` بالرابط العام.

---

## 6) المصادقة والصلاحيات على الخادم

`src/lib/auth/server.ts`:
- تجزئة كلمة المرور **PBKDF2-SHA256** بـ 210,000 تكرار وملح عشوائي 16 بايت، بنفس
  صيغة Web Crypto في الواجهة.
- جلسة = توكن عشوائي 32 بايت يُرسل في كوكي `mirad_admin_session` (HttpOnly,
  SameSite=Lax, Secure في الإنتاج، 12 ساعة)، ويُخزَّن في `admin_sessions` تجزئة
  SHA-256 فقط مع سرّ `SESSION_SECRET`.
- أول دخول للحساب الأساسي `ayatkamal284@gmail.com` يعيّن كلمة المرور مرة واحدة؛
  لا يوجد استرداد أو إعادة تعيين إطلاقاً.
- الحساب الأساسي دائماً `super_admin`، ولا يمكن حذفه أو تغيير دوره.
- Moderator: لا وصول للكتالوج/الكوبونات/التقييمات/الإعدادات/المحرر الحي/المشرفات.
- هيدر المتجر العام لا يحتوي أي رابط أو زر للوحة التحكم (تم التأكد).

في الواجهة: `loginUser` و`setupAdminPassword` تحاولان الخادم أولاً، وتعودان
للوضع المحلي فقط عند 503/انقطاع الشبكة. خطأ كلمة المرور أو عدم التصريح لا يعود
محلياً أبداً. الجلسة القادمة من الخادم تُوسم `server_verified` حتى لا ترفضها
الفحوص المحلية القديمة، وأي رد 401 من bootstrap يمسح الجلسة المحلية ويعيد
التوجيه لتسجيل الدخول.

`src/middleware.ts`: على Vercel مع قاعدة بيانات يمنع تحميل صفحات `/admin`
بدون كوكي جلسة (عدا صفحة الدخول). محلياً بدون قاعدة بيانات يتخطى الحارس
المرور ليبقى الوضع الاحتياطي (localStorage) يعمل كما في المراحل 1–6.

---

## 7) مزامنة الواجهة مع قاعدة البيانات

- `StoreDataSync` (في تخطيط المتجر): يجلب `/api/storefront` ويكتب الكتالوج
  والتقييمات والبانرات ونصوص الصفحات وإعدادات المتجر/الدفع/الشحن والكوبونات في
  مفاتيح localStorage نفسها، ثم يطلق أحداث التحديث.
- `AdminDataSync` (في تخطيط الإدارة): يدمج الطلبات والعميلات من
  `/api/admin/bootstrap` مع المحلي (بالرقم/الهاتف) ويحدّث التقييمات.
- عمليات الحفظ صارت «كتابة محلية فورية + مزامنة خلفية» إلى الـ API في:
  الكتالوج، المحرر الحي، البانرات، إعدادات المتجر/الدفع/الشحن، الكوبونات،
  التقييمات، والطلبات (بما فيها رفع الإيصال).
- عند غياب قاعدة البيانات: كل الطلبات الخلفية تفشل بهدوء، والواجهة تعمل محلياً
  كما في المراحل 1–6.

---

## 8) الأخطاء التي ظهرت وكيف أُصلحت

| # | الخطأ | السبب | الإصلاح |
|---|---|---|---|
| 1 | `You're importing a component that needs useEffect ... Server Components` عند بناء `/api/storefront` | المسار استورد `BANNER_SLOTS` (قيمة) من `banners.ts` الذي يحتوي React hooks | تحويل الاستيراد إلى `import type` فقط وتعريف مواضع البانرات داخل المسار |
| 2 | `Module parse failed ... #target in this` داخل `@vercel/blob/node_modules/undici` | حزمة Blob الحديثة تحتوي صيغة private fields لا يستوعبها webpack في Next 14 | إضافة `experimental.serverComponentsExternalPackages: ["@vercel/blob"]` |
| 3 | `Found lockfile missing swc dependencies` + فشل الالتقاط من الشبكة | `package-lock.json` قديم لا يحتوي حزم SWC المنصّية | `npm install --package-lock-only --ignore-scripts` ثم بناء ناجح بلا التحذير |
| 4 | ترقيم معاملات خاطئ في إدخال `order_items` (أُمسك أثناء المراجعة) | `$8` مكرر و`$9/$10/$11` غير مزوّدة | تصحيحها إلى `$1–$10` مع ربط `catalog_item_id` عبر SKU |
| 5 | 308 Redirect على `/api/...` | `trailingSlash: true` موروث من التصدير الثابت | متعمّد: المتصفح و`fetch` يتبعان 308 مع الحفاظ على الطريقة والجسم. في الاختبار اليدوي استخدمي `/api/.../` أو `curl -L` |
| 6 | تكرار صنف في الكتالوج عند حفظ صنف أساسي (اكتُشف بالتحقق من SQL على Postgres مدمج) | صف الكتالوج يحمل SKU على مستوى الصنف (`MIRAD-SIDR`) بينما المتغيرات داخل `metadata_json` تحمل `MIRAD-SIDR-125`، فلم يطابق `ON CONFLICT` الصف القائم | البحث عن الصف بـ `id` أو الاسم أولاً ثم `UPDATE`، ولا يُستخدم `INSERT` إلا عند عدم وجوده |

لا أخطاء TypeScript متبقية.

---

## 9) نتائج الفحص

```
npm run check   → tsc --noEmit: ✅ بدون أخطاء
npm run build   → next build: ✅ نجح
```

البناء النهائي:
- **38 صفحة** (المتجر، لوحة التحكم، 9 منتجات، 4 باكدجات، 404).
- **21 مسار API** ديناميكي (`ƒ`) كما في الجدول أعلاه.
- لا تحذيرات lockfile في البناء النهائي.

اختبار التشغيل الفعلي (`npm run start` على المنفذ 3000 بدون متغيرات بيئة):

| الاختبار | النتيجة |
|---|---|
| `/api/health/` | ✅ 200 — `database: missing`, `blob: missing` |
| `/api/storefront/` | ✅ 503 عربي واضح بدل الانهيار |
| `/api/auth/login/` (POST) | ✅ 503 — الواجهة تعود للوضع المحلي |
| `/api/admin/bootstrap/` بدون جلسة | ✅ 503 (قاعدة غير مربوطة) |
| `/api/auth/session/` | ✅ 200 `{ authenticated: false }` |
| `/api/auth/logout/` | ✅ 200 |
| الصفحة الرئيسية | ✅ 200، `<html lang="ar" dir="rtl">`، لا رابط لوحة تحكم |
| `/products/`, `/products/1/`, `/packages/10/` | ✅ 200 |
| `/admin/login/` | ✅ 200 مع نموذج الدخول |

اختبار المتصفح الفعلي (E2E للوضع المحلي):
- أول دخول للحساب الأساسي → شاشة تعيين كلمة المرور → لوحة التحكم.
- 11 رابطاً في قائمة Super Admin، وRTL على كل الصفحات.
- المحرر الحي: 6 صفحات، معاينة موبايل/كمبيوتر، تبويب البانرات، وحقل رفع الصورة.
- أخطاء الـ console الوحيدة هي 503 المتوقعة لمحاولات المزامنة بدون قاعدة بيانات؛ لا أخطاء JavaScript.

### التحقق من SQL على Postgres مدمج (PGlite)

لأن بيانات اعتماد Neon غير متاحة محلياً، نُفِّذ `db/schema.sql` و`db/seed-mirad.sql`
على Postgres مدمج (WASM) مرتين متتاليتين، إضافة إلى الاستعلامات الحرجة:

| البند | النتيجة |
|---|---|
| الجداول | 15 جدولاً |
| الكتالوج بعد البذر | 13 عنصراً (9 منتجات + 4 باكدجات) |
| المحافظات | 27 |
| التقييمات / المستخدمون / الكوبونات / محتوى الموقع | 10 / 12 / 2 / 7 |
| إعادة التشغيل | نفس الأعداد بلا تكرار ✅ |
| استعلام التقييمات المنشورة (JOIN) | 10 صفوف ✅ |
| حفظ طلب + بنود + إحصاءات العميلة | `orders_count = 1`, `total_spent = 297`, أرقام الطلبات ✅ |
| حفظ صنف موجود | تحديث الصف القائم بدلاً من إنشاء نسخة ✅ |
| جلسة إدارية + قراءتها | تعمل ✅ |

القاعدة الفعلية Neon تحتاج `npm run db:setup` بمتغير `DATABASE_URL` الحقيقي.

---

## 10) الخطوات المتبقية على Vercel بعد الـ push

1. **دفع الكود** إلى المستودع وربط المشروع بـ Vercel (أو `vercel --prod`).
2. **التأكد من متغيرات البيئة** في Vercel:
   - `DATABASE_URL` و/أو `POSTGRES_URL` و`DATABASE_URL_UNPOOLED` — تأتي عادة من تكامل Neon.
   - `BLOB_READ_WRITE_TOKEN` من تكامل Vercel Blob (`mirad-store`)، أو ربط المتجر عبر Vercel OIDC (`BLOB_STORE_ID` + `VERCEL_OIDC_TOKEN`).
   - `SESSION_SECRET` — قيمة عشوائية طويلة (موصى بها؛ بدونها يُشتق سر تطويري).
3. **تشغيل المخطط والبذر على Neon** من جهاز محلي:
   ```bash
   vercel env pull .env.local      # أو ضعي DATABASE_URL يدوياً في .env.local
   npm install
   npm run db:setup
   ```
   أو نفّذي `db/schema.sql` و`db/seed-mirad.sql` من Neon SQL Editor.
4. **إعادة النشر** بعد ضبط المتغيرات.
5. **التحقق:** افتحي `/api/health` ويجب أن يظهر `database: configured` و`blob: configured`.
6. **أول دخول:** `/admin/login/` بالحساب `ayatkamal284@gmail.com` → تعيين كلمة المرور
   مرة واحدة (تُخزَّن تجزئتها في Neon). لا توجد إعادة تعيين بعد ذلك.
7. **إضافة المشرفات** من قسم «المشرفات»؛ كل مشرفة تعيّن كلمة مرورها عند أول دخول.
8. **اختبار عملي:** رفع صورة منتج، نشر بانر، طلب تجريبي + إيصال، ثم مراجعة الطلب في لوحة التحكم.
9. **ملاحظات تشغيل:**
   - التخزين المحلي يبقى ذاكرة عرض؛ التعديلات تُزامَن إلى Neon عبر الـ API عند توفر الجلسة.
   - يفضّل مسح localStorage لكل مستخدم عند أول انتقال إلى النسخة السحابية لتجنب بيانات قديمة.
   - الكوكي `Secure` يعمل على Vercel (HTTPS)، وليس على `file://`.

---

## 11) إضافة Upstash Redis (`mirad-redis`)

### 11.1 ما أُضيف

- `@upstash/redis` في التبعيات.
- `src/lib/cache/redis.ts`: عميل اتصال كسول، مهلة 1.5 ثانية لكل عملية، وfallback آمن (لا اتصال عند الاستيراد، ولا انهيار عند الفشل).
- `src/lib/cache/rate-limit.ts`: تحديد معدل موحّد ورسالة 429 عربية.
- كاش لحمولة `/api/storefront` مع إبطال تلقائي من مسارات التعديل.
- دمج أسعار المحافظات الـ27 من `shipping_rates` في الحمولة المخزّنة (تخصيص الإدارة يغلب المرجع).
- `/api/health` يعرض حالة Redis (`configured` / `missing`) دون كشف أي أسرار.

### 11.2 متغيرات البيئة

| المتغير | الاستخدام |
|---|---|
| `KV_REST_API_URL` + `KV_REST_API_TOKEN` | الزوج الأول (تكامل Vercel/Upstash) |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` | بديل قياسي |
| `REDIS_URL` | إن كان رابط Upstash (`rediss://default:TOKEN@HOST:6379`) يُشتق منه عنوان REST والتوكن |

يُختار أول زوج متوفر. `REDIS_URL` لخادم TCP غير Upstash يحتاج عميلاً مباشراً،
وهو غير مستخدم في بيئة Vercel Serverless. كلها موثقة في `.env.example`.

### 11.3 الكاش وإبطاله

- **المفتاح:** `mirad:cache:storefront:v1`، **TTL:** 60 ثانية.
- يخزّن حمولة المتجر العامة كاملة: الكتالوج والمنتجات والباكدجات، التقييمات المنشورة، البانرات، نصوص الصفحات، إعدادات المتجر/الدفع/الشحن، أسعار 27 محافظة، والكوبونات.
- الاستجابة تحمل ترويسة `X-Mirad-Cache: HIT` أو `MISS` للتحقق.
- **الإبطال:** كل مسار تعديل ناجح (الكتالوج، البانرات، الإعدادات، الكوبونات، محتوى الصفحات، التقييمات) يستدعي `invalidateStorefrontCache()` الذي يحذف المفتاح، فيقرأ الطلب التالي من Neon مباشرة.
- عند غياب Redis أو فشله أو تجاوز المهلة: تُقرأ البيانات من Neon كما قبل (fallback).

### 11.4 تحديد المعدل (Rate Limiting)

| المسار | الحد |
|---|---|
| `POST /api/auth/login` | 20 محاولة/10 دقائق لكل IP، و5 محاولات/10 دقائق لكل IP + بريد (البريد يُجزَّأ في المفتاح) |
| `POST /api/orders` | 10 طلبات/10 دقائق لكل IP |
| `POST /api/receipts` | 10 رفعات/10 دقائق لكل IP |
| `POST /api/uploads` | 20 رفعة/10 دقائق لكل IP بعد التحقق من الجلسة |

النافذة ثابتة عبر `INCR` + `EXPIRE`. عند التجاوز يعيد المسار **429** مع رسالة
عربية واضحة وترويسة `Retry-After`. عند غياب Redis يمر الطلب (لا تعطيل للمتجر).

### 11.5 الأمان والصلاحيات

- لا يصل أي توكن أو سر إلى الواجهة؛ كل عمليات Redis داخل Route Handlers.
- الكاش يحتوي بيانات المتجر العامة فقط، وليس الجلسات أو الطلبات أو بيانات العميلات.
- صلاحيات Super Admin وModerator وحارس الـ Middleware لم تتغير.
- البريد الإلكتروني يُخزَّن مجزّأً في مفاتيح تحديد المعدل، لا كنص صريح.

### 11.6 الفحص

- `npm run check` ✅ بدون أخطاء.
- `npm run build` ✅ نجح — 38 صفحة + 21 مسار API + Middleware.
- اختبار التشغيل بدون Redis: `/api/health/` يعرض `redis: "missing"`، والصفحات 200، ومسارات الـ API تعمل بالـ fallback (503 عند غياب قاعدة البيانات أيضاً).
- لم تُجرَّب عمليات Redis الفعلية محلياً لعدم توفر بيانات `mirad-redis` في هذه البيئة؛ تُجرَّب بعد النشر.

### 11.7 المتبقي على Vercel بعد الـ push

1. التأكد من وجود `KV_REST_API_URL` و`KV_REST_API_TOKEN` (أو `UPSTASH_REDIS_REST_URL` و`UPSTASH_REDIS_REST_TOKEN`) في بيئات مشروع `mirad-store`.
2. إعادة النشر.
3. فتح `/api/health/` والتأكد من `redis: "configured"`.
4. زيارة المتجر ثم فتح Upstash لمراقبة الأوامر والذاكرة (الكاش يُخزَّن 60 ثانية فقط).

---

## 12) تقييم الجاهزية

| المحور | التقييم |
|---|---|
| Next.js ديناميكي على Vercel | ✅ مكتمل |
| Neon Postgres (مخطط + بذر + اتصال + API) | ✅ نُفِّذ البذر على قاعدة Neon |
| Vercel Blob (صور + إيصالات + حد 5MB) | ✅ مكتمل (يدعم التوكن أو OIDC) |
| Upstash Redis (كاش + Rate Limiting + fallback) | ✅ مكتمل |
| جلسات الخادم والصلاحيات | ✅ Super Admin / Moderator |
| الحفاظ على المراحل 1–6 والاحتياط المحلي | ✅ مكتمل |
| العربية RTL والواجهة | ✅ مفحوصة |
| `npm run check` / `npm run build` | ✅ ناجحان |
| تنفيذ schema/seed على Neon | ✅ مكتمل (14 ديسمبر 2026) |
| رفع Blob حقيقي واختبار Redis بعد إعادة النشر | ⏳ متبقٍ |

**الخلاصة:** المشروع جاهز للدفع والنشر على Vercel. تم تنفيذ تهيئة Neon فعلياً؛
المتبقي هو إعادة النشر وفحص `/api/health/` وأول دخول للمديرة العامة، ثم اختبار
رفع/طلب واحد.

---

## ملحق: سجل التنفيذ الفعلي (14 ديسمبر 2026)

- Vercel CLI: الإصدار 69.1.0، الحساب `ayatkamal284-glitch`.
- ربط المشروع محلياً بـ `mirad-store` عبر `vercel link` (أنشأ مجلد `.vercel/`).
- `vercel env pull .env.local --environment=production`: سحب متغيرات الإنتاج (54 مفتاحاً) إلى `.env.local` دون طباعة أي قيم.
- `.env.local` مستبعد من Git ولا يظهر في `git status`.
- لا يوجد `BLOB_READ_WRITE_TOKEN` في بيئة الإنتاج؛ متجر Blob مربوط عبر Vercel OIDC مع `BLOB_STORE_ID`، وتم تحديث `isBlobConfigured()` لدعم الحالتين.
- لا يوجد `SESSION_SECRET` في بيئة الإنتاج؛ يُنصح بإضافته.
- `npm run db:setup` ✅: 47 جملة مخطط + 17 جملة بذر.
- التحقق من Neon: 15 جدولاً، 13 صنفاً (9 منتجات + 4 باكدجات)، 27 محافظة، 10 تقييمات، 12 مستخدماً، 2 كوبون. المديرة العامة `ayatkamal284@gmail.com` بدور `super_admin` وتحتاج تعيين كلمة المرور عند أول دخول.
- `npm run check` ✅ و`npm run build` ✅.
- ملاحظة Git: بعد `git fetch origin` ما زال `origin/main` عند `3a9177d` بينما المحلي `f8c4cc4` (ahead 16, behind 1)؛ يجب إتمام الـ force push قبل الاعتماد على نشر Git.
