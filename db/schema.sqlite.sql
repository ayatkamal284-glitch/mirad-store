-- ============================================================
-- Mirad Static Store — Cloudflare D1 (SQLite) schema
-- Brand isolation: brand_id ('mirad' | 'dreyyoo')
-- ============================================================
-- ملاحظات:
-- * SQLite لا يدعم أنواع ENUM/JSONB، لذا تُستخدم TEXT + CHECK.
-- * كل قيد UNIQUE يشمل brand_id حتى لا تتعارض بيانات مِيرَاد مع DrEyYoO.
-- * كل جدول يحمل brand_id (بما فيها reviews و stock_notifications).
-- ============================================================

PRAGMA foreign_keys = ON;

-- Table: brands
CREATE TABLE IF NOT EXISTS brands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  logo_url TEXT,
  description_ar TEXT,
  description_en TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Table: users
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name_ar TEXT NOT NULL,
  full_name_en TEXT,
  email TEXT NOT NULL,
  -- لا تُخزَّن كلمات مرور نصية. عند أول دخول تُثبَّت تجزئة PBKDF2-SHA256 هنا.
  password_hash TEXT,
  password_salt TEXT,
  password_iterations INTEGER,
  password_set_at TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer', 'guest', 'admin', 'moderator', 'super_admin')),
  is_email_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_email_verified IN (0, 1)),
  last_login_at TEXT,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (brand_id, email)
);

-- Table: admin_sessions (جلسات لوحة التحكم على الخادم)
-- يُخزَّن تجزئة SHA-256 للتوكن فقط، وليس التوكن نفسه.
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'moderator', 'admin')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_user_id ON admin_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);

-- Table: site_content
CREATE TABLE IF NOT EXISTS site_content (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key_name TEXT NOT NULL,
  value_ar TEXT NOT NULL,
  value_en TEXT,
  locale TEXT NOT NULL DEFAULT 'ar' CHECK (locale IN ('ar', 'en')),
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (brand_id, key_name)
);

-- Table: banners
-- كل بانر = صورة واحدة، ويمكن ربط 1..10 بانرات كمجموعة تقليب
CREATE TABLE IF NOT EXISTS banners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title_ar TEXT NOT NULL,
  title_en TEXT,
  description_ar TEXT,
  description_en TEXT,
  image_url TEXT NOT NULL,
  link_url TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  carousel_duration INTEGER NOT NULL DEFAULT 5000, -- مدة التقليب بالمللي ثانية
  slot TEXT NOT NULL DEFAULT 'home',
  subtitle_ar TEXT,
  alt_ar TEXT,
  auto_play INTEGER NOT NULL DEFAULT 1 CHECK (auto_play IN (0, 1)),
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Table: catalog_items
-- type = 'product' (منتج فردي) أو 'package' (باكدجة)
CREATE TABLE IF NOT EXISTS catalog_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  name_ar TEXT NOT NULL,
  name_en TEXT,
  description_ar TEXT,
  description_en TEXT,
  type TEXT NOT NULL DEFAULT 'product' CHECK (type IN ('product', 'package')),
  weight REAL,                              -- الوزن بالكيلوجرام
  price REAL NOT NULL,
  compare_at_price REAL,                    -- السعر قبل الخصم
  sku TEXT,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  is_available INTEGER NOT NULL DEFAULT 1 CHECK (is_available IN (0, 1)),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  image_url TEXT,
  package_items_json TEXT,                  -- عناصر الباكدجة (JSON)
  metadata_json TEXT,                       -- المكونات وطريقة الاستخدام وغيرها (JSON)
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_deleted INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (brand_id, sku)
);

-- Table: stock_notifications
CREATE TABLE IF NOT EXISTS stock_notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  catalog_item_id INTEGER NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  is_notified INTEGER NOT NULL DEFAULT 0 CHECK (is_notified IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (brand_id, catalog_item_id, email)
);

-- Table: reviews
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  catalog_item_id INTEGER NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title_ar TEXT,
  title_en TEXT,
  comment_ar TEXT NOT NULL,
  comment_en TEXT,
  is_approved INTEGER NOT NULL DEFAULT 0 CHECK (is_approved IN (0, 1)),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  source TEXT NOT NULL DEFAULT 'submission' CHECK (source IN ('seed', 'submission')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Table: coupons
CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  type TEXT NOT NULL CHECK (type IN ('percentage', 'fixed')),
  value REAL NOT NULL,
  min_order_amount REAL,
  max_uses INTEGER,
  uses_count INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  expires_at TEXT,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (brand_id, code)
);

-- Table: shipping_rates
CREATE TABLE IF NOT EXISTS shipping_rates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  province TEXT NOT NULL,
  price REAL NOT NULL,
  is_free_above_amount REAL,
  is_free INTEGER NOT NULL DEFAULT 0 CHECK (is_free IN (0, 1)),
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (brand_id, province)
);

-- Table: orders
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  brand_id TEXT NOT NULL DEFAULT 'mirad',

  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),

  payment_method TEXT NOT NULL DEFAULT 'cash_on_delivery'
    CHECK (payment_method IN ('cash_on_delivery', 'wallet', 'mada', 'paypal')),
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),

  subtotal REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  shipping_amount REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL DEFAULT 0,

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
  shipping_company TEXT,
  tracking_number TEXT,
  delivery_notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);

-- Table: order_items
-- بنود الطلب: منتج/باكدج + المتغيّر المختار (الوزن/الحجم) + الكمية والسعر وقت الطلب.
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  catalog_item_id INTEGER REFERENCES catalog_items(id) ON DELETE SET NULL,
  item_type TEXT NOT NULL DEFAULT 'product'
    CHECK (item_type IN ('product', 'package')),
  name_ar TEXT NOT NULL,
  variant_id TEXT,
  variant_label TEXT,
  sku TEXT,
  unit_price REAL NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  line_total REAL NOT NULL DEFAULT 0,
  free_shipping INTEGER NOT NULL DEFAULT 0 CHECK (free_shipping IN (0, 1)),
  section TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Table: customers (ملفات العميلات الموحّدة)
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  phone TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  province TEXT,
  city TEXT,
  address_detail TEXT,
  orders_count INTEGER NOT NULL DEFAULT 0,
  total_spent REAL NOT NULL DEFAULT 0,
  first_order_at TEXT,
  last_order_at TEXT,
  order_numbers TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (brand_id, phone)
);

-- Table: page_content (نصوص الصفحات القابلة للتحرير)
CREATE TABLE IF NOT EXISTS page_content (
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  page_key TEXT NOT NULL,
  field_key TEXT NOT NULL,
  value_ar TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (brand_id, page_key, field_key)
);

-- Table: store_settings (إعدادات المتجر كوثائق JSON نصية)
CREATE TABLE IF NOT EXISTS store_settings (
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  key_name TEXT NOT NULL,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (brand_id, key_name)
);

-- Table: customer_followups (سجل متابعة 4 أسابيع)
CREATE TABLE IF NOT EXISTS customer_followups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  phone_normalized TEXT NOT NULL,
  phone TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  program_type TEXT NOT NULL DEFAULT 'متابعة مستقلة',
  program_name TEXT,
  renewal_count INTEGER NOT NULL DEFAULT 1,
  week1 INTEGER NOT NULL DEFAULT 0 CHECK (week1 IN (0, 1)),
  week2 INTEGER NOT NULL DEFAULT 0 CHECK (week2 IN (0, 1)),
  week3 INTEGER NOT NULL DEFAULT 0 CHECK (week3 IN (0, 1)),
  week4 INTEGER NOT NULL DEFAULT 0 CHECK (week4 IN (0, 1)),
  closing_sent INTEGER NOT NULL DEFAULT 0 CHECK (closing_sent IN (0, 1)),
  closing_sent_at TEXT,
  form_received INTEGER NOT NULL DEFAULT 0 CHECK (form_received IN (0, 1)),
  inbody_received INTEGER NOT NULL DEFAULT 0 CHECK (inbody_received IN (0, 1)),
  weekly_notes TEXT NOT NULL DEFAULT '{}',
  history TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (brand_id, phone_normalized)
);

-- Table: admin_audit_log (سجل التعديلات الإداري المعزول لكل براند)
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id TEXT NOT NULL DEFAULT 'mirad',
  actor_email TEXT,
  action TEXT NOT NULL,
  target TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- Indexes for brand-scoped queries
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_brands_brand_id ON brands(brand_id);
CREATE INDEX IF NOT EXISTS idx_users_brand_id ON users(brand_id);
CREATE INDEX IF NOT EXISTS idx_site_content_brand_id ON site_content(brand_id);
CREATE INDEX IF NOT EXISTS idx_banners_brand_id ON banners(brand_id);
CREATE INDEX IF NOT EXISTS idx_catalog_items_brand_id ON catalog_items(brand_id);
CREATE INDEX IF NOT EXISTS idx_catalog_items_brand_type ON catalog_items(brand_id, type);
CREATE INDEX IF NOT EXISTS idx_stock_notifications_brand_id ON stock_notifications(brand_id);
CREATE INDEX IF NOT EXISTS idx_reviews_brand_id ON reviews(brand_id);
CREATE INDEX IF NOT EXISTS idx_reviews_item ON reviews(brand_id, catalog_item_id);
CREATE INDEX IF NOT EXISTS idx_coupons_brand_id ON coupons(brand_id);
CREATE INDEX IF NOT EXISTS idx_shipping_rates_brand_id ON shipping_rates(brand_id);
CREATE INDEX IF NOT EXISTS idx_orders_brand_id ON orders(brand_id);
CREATE INDEX IF NOT EXISTS idx_orders_brand_status ON orders(brand_id, status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_brand_id ON order_items(brand_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_brands_brand_id ON brands(brand_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_brand_number ON orders(brand_id, order_number);
CREATE INDEX IF NOT EXISTS idx_orders_brand_status ON orders(brand_id, status);
CREATE INDEX IF NOT EXISTS idx_banners_brand_slot ON banners(brand_id, slot, sort_order);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(brand_id, status);
CREATE INDEX IF NOT EXISTS idx_customers_brand_id ON customers(brand_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_followups_brand_phone
  ON customer_followups(brand_id, phone_normalized);
CREATE INDEX IF NOT EXISTS idx_customer_followups_brand
  ON customer_followups(brand_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_brand
  ON admin_audit_log(brand_id, created_at DESC);

-- ============================================================
-- Default Mirad reference rows (idempotent)
-- ============================================================
INSERT OR IGNORE INTO brands (name_ar, name_en, logo_url, description_ar, brand_id, sort_order)
VALUES ('مِيرَاد', 'Mirad', '/images/mirad/logo-mirad.jpg', 'متجر مِيرَاد للمنتجات الطبيعية والحنا والباكدجات', 'mirad', 1);

INSERT OR IGNORE INTO site_content (key_name, value_ar, value_en, locale, brand_id)
VALUES
  ('brand_name', 'مِيرَاد', 'Mirad', 'ar', 'mirad'),
  ('welcome_message', 'مرحباً بكم في متجر مِيرَاد', 'Welcome to Mirad Store', 'ar', 'mirad'),
  ('shipping_policy', 'سياسة الشحن: نشحن إلى جميع محافظات مصر خلال 2-5 أيام عمل، والشحن مجاني لباكدجي الفخامة والملكة', 'Shipping policy: across Egypt within 2-5 business days; free for Fakhama and Queen bundles', 'ar', 'mirad'),
  ('return_policy', 'سياسة الإرجاع: يمكن مناقشة الاستبدال خلال 14 يوماً للمنتجات المغلقة وغير المستخدمة', 'Return policy: exchange within 14 days for unopened unused products', 'ar', 'mirad');

INSERT OR IGNORE INTO coupons (code, name_ar, name_en, type, value, brand_id)
VALUES ('WELCOME10', 'كوبون ترحيبي 10%', 'Welcome Coupon', 'percentage', 10, 'mirad');

-- أسعار الشحن المعتمدة للمحافظات الـ27 (بالجنيه المصري).
-- المصدر الموحّد في الواجهة: src/lib/shipping/egypt.ts
INSERT OR IGNORE INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id, sort_order)
VALUES
  ('القاهرة', 112.00, 0, NULL, 'mirad', 1),
  ('الجيزة', 112.00, 0, NULL, 'mirad', 2),
  ('الإسكندرية', 117.00, 0, NULL, 'mirad', 3),
  ('القليوبية', 125.00, 0, NULL, 'mirad', 4),
  ('الدقهلية', 125.00, 0, NULL, 'mirad', 5),
  ('الشرقية', 125.00, 0, NULL, 'mirad', 6),
  ('الغربية', 125.00, 0, NULL, 'mirad', 7),
  ('المنوفية', 125.00, 0, NULL, 'mirad', 8),
  ('البحيرة', 125.00, 0, NULL, 'mirad', 9),
  ('كفر الشيخ', 125.00, 0, NULL, 'mirad', 10),
  ('دمياط', 125.00, 0, NULL, 'mirad', 11),
  ('بورسعيد', 125.00, 0, NULL, 'mirad', 12),
  ('الإسماعيلية', 125.00, 0, NULL, 'mirad', 13),
  ('السويس', 125.00, 0, NULL, 'mirad', 14),
  ('الفيوم', 155.00, 0, NULL, 'mirad', 15),
  ('بني سويف', 155.00, 0, NULL, 'mirad', 16),
  ('المنيا', 155.00, 0, NULL, 'mirad', 17),
  ('أسيوط', 155.00, 0, NULL, 'mirad', 18),
  ('سوهاج', 155.00, 0, NULL, 'mirad', 19),
  ('قنا', 155.00, 0, NULL, 'mirad', 20),
  ('الأقصر', 155.00, 0, NULL, 'mirad', 21),
  ('أسوان', 155.00, 0, NULL, 'mirad', 22),
  ('البحر الأحمر', 155.00, 0, NULL, 'mirad', 23),
  ('مطروح', 155.00, 0, NULL, 'mirad', 24),
  ('شمال سيناء', 300.00, 0, NULL, 'mirad', 25),
  ('جنوب سيناء', 300.00, 0, NULL, 'mirad', 26),
  ('الوادي الجديد', 300.00, 0, NULL, 'mirad', 27);
