-- ============================================================
-- Mirad Store — Neon Postgres schema
-- Brand isolation: brand_id ('mirad' | 'dreyyoo')
-- ============================================================
-- ملاحظات:
-- * الملف قابل لإعادة التشغيل: CREATE ... IF NOT EXISTS + ALTER ... IF NOT EXISTS.
-- * الأعلام المنطقية (is_available ...) محفوظة كـ SMALLINT (0/1) بنفس عقد
--   الطبقة القديمة، مع CHECK، وتُطبَّع إلى boolean في طبقة الـ API.
-- * الأسعار DOUBLE PRECISION لتصل إلى JavaScript كأرقام مباشرة.
-- * التواريخ TIMESTAMPTZ وتُعاد بصيغة ISO.
-- * الملف الأصلي لـ Cloudflare D1 محفوظ في db/schema.sqlite.sql.
-- ============================================================

BEGIN;

-- Table: brands
CREATE TABLE IF NOT EXISTS brands (
  id SERIAL PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  logo_url TEXT,
  description_ar TEXT,
  description_en TEXT,
  is_active SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_brands_brand_id ON brands (brand_id);

-- Table: users (admins + customers)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name_ar TEXT NOT NULL,
  full_name_en TEXT,
  email TEXT NOT NULL,
  -- لا تُخزَّن كلمات مرور نصية. عند أول دخول تُثبَّت تجزئة PBKDF2-SHA256 هنا.
  password_hash TEXT,
  password_salt TEXT,
  password_iterations INTEGER,
  password_set_at TIMESTAMPTZ,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer', 'guest', 'admin', 'moderator', 'super_admin')),
  is_email_verified SMALLINT NOT NULL DEFAULT 0 CHECK (is_email_verified IN (0, 1)),
  last_login_at TIMESTAMPTZ,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, email)
);

-- Table: admin_sessions (server-side sessions for the dashboard)
-- يُخزَّن تجزئة SHA-256 للتوكن فقط، وليس التوكن نفسه.
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'moderator', 'admin')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: site_content
CREATE TABLE IF NOT EXISTS site_content (
  id SERIAL PRIMARY KEY,
  key_name TEXT NOT NULL,
  value_ar TEXT NOT NULL,
  value_en TEXT,
  locale TEXT NOT NULL DEFAULT 'ar' CHECK (locale IN ('ar', 'en')),
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, key_name)
);

-- Table: banners
-- كل صف = صورة واحدة داخل بانر قسم. الصور من 1 إلى 10 لكل slot،
-- وcarousel_duration بالمللي ثانية، وauto_play يفعّل/يوقف التقليب.
CREATE TABLE IF NOT EXISTS banners (
  id SERIAL PRIMARY KEY,
  title_ar TEXT NOT NULL,
  title_en TEXT,
  description_ar TEXT,
  description_en TEXT,
  image_url TEXT NOT NULL,
  link_url TEXT,
  is_active SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  carousel_duration INTEGER NOT NULL DEFAULT 5000,
  slot TEXT NOT NULL DEFAULT 'home',
  subtitle_ar TEXT,
  alt_ar TEXT,
  auto_play SMALLINT NOT NULL DEFAULT 1 CHECK (auto_play IN (0, 1)),
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: catalog_items
-- type = 'product' (منتج فردي) أو 'package' (باكدجة)
CREATE TABLE IF NOT EXISTS catalog_items (
  id SERIAL PRIMARY KEY,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  name_ar TEXT NOT NULL,
  name_en TEXT,
  description_ar TEXT,
  description_en TEXT,
  type TEXT NOT NULL DEFAULT 'product' CHECK (type IN ('product', 'package')),
  weight DOUBLE PRECISION,
  price DOUBLE PRECISION NOT NULL,
  compare_at_price DOUBLE PRECISION,
  sku TEXT,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  is_available SMALLINT NOT NULL DEFAULT 1 CHECK (is_available IN (0, 1)),
  is_featured SMALLINT NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  image_url TEXT,
  package_items_json TEXT,
  metadata_json TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_deleted SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, sku)
);

-- Table: stock_notifications
CREATE TABLE IF NOT EXISTS stock_notifications (
  id SERIAL PRIMARY KEY,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  catalog_item_id INTEGER NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  is_notified SMALLINT NOT NULL DEFAULT 0 CHECK (is_notified IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, catalog_item_id, email)
);

-- Table: reviews
CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  catalog_item_id INTEGER NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title_ar TEXT,
  title_en TEXT,
  comment_ar TEXT NOT NULL,
  comment_en TEXT,
  is_approved SMALLINT NOT NULL DEFAULT 0 CHECK (is_approved IN (0, 1)),
  is_featured SMALLINT NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  source TEXT NOT NULL DEFAULT 'submission' CHECK (source IN ('seed', 'submission')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: coupons
CREATE TABLE IF NOT EXISTS coupons (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  type TEXT NOT NULL CHECK (type IN ('percentage', 'fixed')),
  value DOUBLE PRECISION NOT NULL,
  min_order_amount DOUBLE PRECISION,
  max_uses INTEGER,
  uses_count INTEGER NOT NULL DEFAULT 0,
  is_active SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  expires_at TIMESTAMPTZ,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, code)
);

-- Table: shipping_rates
CREATE TABLE IF NOT EXISTS shipping_rates (
  id SERIAL PRIMARY KEY,
  province TEXT NOT NULL,
  price DOUBLE PRECISION NOT NULL,
  is_free_above_amount DOUBLE PRECISION,
  is_free SMALLINT NOT NULL DEFAULT 0 CHECK (is_free IN (0, 1)),
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  is_active SMALLINT NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, province)
);

-- Table: orders
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_method TEXT NOT NULL DEFAULT 'cash_on_delivery'
    CHECK (payment_method IN ('cash_on_delivery', 'wallet', 'mada', 'paypal')),
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  subtotal DOUBLE PRECISION NOT NULL DEFAULT 0,
  discount_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  shipping_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  total_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  province TEXT,
  city TEXT,
  address_detail TEXT,
  postal_code TEXT,
  customer_name_ar TEXT NOT NULL,
  customer_name_en TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  notes_ar TEXT,
  notes_en TEXT,
  coupon_code TEXT,
  payment_reference TEXT,
  receipt_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_order_number ON orders (brand_id, order_number);

-- Table: order_items
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  catalog_item_id INTEGER REFERENCES catalog_items(id) ON DELETE SET NULL,
  item_type TEXT NOT NULL DEFAULT 'product' CHECK (item_type IN ('product', 'package')),
  name_ar TEXT NOT NULL,
  variant_id TEXT,
  variant_label TEXT,
  sku TEXT,
  unit_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  line_total DOUBLE PRECISION NOT NULL DEFAULT 0,
  free_shipping SMALLINT NOT NULL DEFAULT 0 CHECK (free_shipping IN (0, 1)),
  section TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table: customers (ملفات العميلات الموحّدة)
CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  phone TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  province TEXT,
  city TEXT,
  address_detail TEXT,
  orders_count INTEGER NOT NULL DEFAULT 0,
  total_spent DOUBLE PRECISION NOT NULL DEFAULT 0,
  first_order_at TIMESTAMPTZ,
  last_order_at TIMESTAMPTZ,
  order_numbers JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand_id, phone)
);

-- Table: page_content (نصوص الصفحات القابلة للتحرير من Live Editor)
CREATE TABLE IF NOT EXISTS page_content (
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  page_key TEXT NOT NULL,
  field_key TEXT NOT NULL,
  value_ar TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (brand_id, page_key, field_key)
);

-- Table: store_settings (إعدادات المتجر كوثائق JSONB)
CREATE TABLE IF NOT EXISTS store_settings (
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  key_name TEXT NOT NULL,
  value_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (brand_id, key_name)
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_users_brand_id ON users(brand_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_user_id ON admin_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_site_content_brand_id ON site_content(brand_id);
CREATE INDEX IF NOT EXISTS idx_banners_brand_id ON banners(brand_id);
CREATE INDEX IF NOT EXISTS idx_banners_brand_slot ON banners(brand_id, slot, sort_order);
CREATE INDEX IF NOT EXISTS idx_catalog_items_brand_id ON catalog_items(brand_id);
CREATE INDEX IF NOT EXISTS idx_catalog_items_brand_type ON catalog_items(brand_id, type);
CREATE INDEX IF NOT EXISTS idx_stock_notifications_brand_id ON stock_notifications(brand_id);
CREATE INDEX IF NOT EXISTS idx_reviews_brand_id ON reviews(brand_id);
CREATE INDEX IF NOT EXISTS idx_reviews_item ON reviews(brand_id, catalog_item_id);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(brand_id, status);
CREATE INDEX IF NOT EXISTS idx_coupons_brand_id ON coupons(brand_id);
CREATE INDEX IF NOT EXISTS idx_shipping_rates_brand_id ON shipping_rates(brand_id);
CREATE INDEX IF NOT EXISTS idx_orders_brand_id ON orders(brand_id);
CREATE INDEX IF NOT EXISTS idx_orders_brand_status ON orders(brand_id, status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_brand_id ON order_items(brand_id);
CREATE INDEX IF NOT EXISTS idx_customers_brand_id ON customers(brand_id);

-- ============================================================
-- Idempotent upgrades for databases created by an earlier schema
-- ============================================================
ALTER TABLE banners ADD COLUMN IF NOT EXISTS slot TEXT NOT NULL DEFAULT 'home';
ALTER TABLE banners ADD COLUMN IF NOT EXISTS subtitle_ar TEXT;
ALTER TABLE banners ADD COLUMN IF NOT EXISTS alt_ar TEXT;
ALTER TABLE banners ADD COLUMN IF NOT EXISTS auto_play SMALLINT NOT NULL DEFAULT 1;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number TEXT;
ALTER TABLE catalog_items ADD COLUMN IF NOT EXISTS is_deleted SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS author_name TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'submission';
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS section TEXT;

-- ============================================================
-- سجل متابعة العميلات (4 أسابيع) — معزول لكل براند ومرتبط بالهاتف
-- ============================================================
CREATE TABLE IF NOT EXISTS customer_followups (
  id SERIAL PRIMARY KEY,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  phone_normalized TEXT NOT NULL,
  phone TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  program_type TEXT NOT NULL DEFAULT 'متابعة مستقلة',
  program_name TEXT,
  renewal_count INTEGER NOT NULL DEFAULT 1,
  week1 SMALLINT NOT NULL DEFAULT 0 CHECK (week1 IN (0, 1)),
  week2 SMALLINT NOT NULL DEFAULT 0 CHECK (week2 IN (0, 1)),
  week3 SMALLINT NOT NULL DEFAULT 0 CHECK (week3 IN (0, 1)),
  week4 SMALLINT NOT NULL DEFAULT 0 CHECK (week4 IN (0, 1)),
  closing_sent SMALLINT NOT NULL DEFAULT 0 CHECK (closing_sent IN (0, 1)),
  closing_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_followups_brand_phone
  ON customer_followups (brand_id, phone_normalized);
CREATE INDEX IF NOT EXISTS idx_customer_followups_brand
  ON customer_followups (brand_id, updated_at DESC);

-- حقول الدفعة الثانية: متابعة Google Form / InBody وملاحظات أسبوعية وأرشيف الدورات
ALTER TABLE customer_followups ADD COLUMN IF NOT EXISTS form_received SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE customer_followups ADD COLUMN IF NOT EXISTS inbody_received SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE customer_followups ADD COLUMN IF NOT EXISTS weekly_notes JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE customer_followups ADD COLUMN IF NOT EXISTS history JSONB NOT NULL DEFAULT '[]'::jsonb;

-- بيانات الشحن/التوصيل في الطلبات (اختيارية للطلبات المادية)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_company TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_number TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_notes TEXT;

-- سجل التعديلات الإداري المعزول لكل براند
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id SERIAL PRIMARY KEY,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  actor_email TEXT,
  action TEXT NOT NULL,
  target TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_brand
  ON admin_audit_log (brand_id, created_at DESC);

COMMIT;
