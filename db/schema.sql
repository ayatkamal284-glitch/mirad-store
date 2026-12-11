-- ============================================================
-- Database Schema for Mirad Static Store
-- Brand isolation: brand_id ('mirad' | 'dreyyoo')
-- ============================================================

-- Table: brands
-- Stores brand information with isolation support
-- ============================================================
CREATE TABLE brands (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name_ar VARCHAR(100) NOT NULL,
  name_en VARCHAR(100),
  logo_url VARCHAR(255),
  description_ar TEXT,
  description_en TEXT,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  brand_id VARCHAR(50) DEFAULT 'mirad', -- Isolation: 'mirad' or 'dreyyoo'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default brand: مِيرَاد
INSERT INTO brands (name_ar, name_en, logo_url, description_ar, brand_id, sort_order)
VALUES ('مِيرَاد', 'Mirad', NULL, 'متجر مِيرَاد للمنتجات والحنا', 'mirad', 1);

-- Table: users
-- Store customer and account users with brand isolation
-- ============================================================
CREATE TABLE users (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  full_name_ar VARCHAR(150) NOT NULL,
  full_name_en VARCHAR(150),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  role ENUM('customer', 'guest', 'admin', 'moderator') DEFAULT 'customer',
  is_email_verified BOOLEAN DEFAULT false,
  last_login_at TIMESTAMP,
  brand_id VARCHAR(50) DEFAULT 'mirad', -- Isolation: 'mirad' or 'dreyyoo'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: site_content
-- Global site content editable via control panel (banners, policies, etc.)
-- ============================================================
CREATE TABLE site_content (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  key_name VARCHAR(100) NOT NULL UNIQUE,
  value_ar TEXT NOT NULL,
  value_en TEXT,
  locale ENUM('ar', 'en') DEFAULT 'ar',
  brand_id VARCHAR(50) DEFAULT 'mirad',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default site content for مِيرَاد
INSERT INTO site_content (key_name, value_ar, value_en, locale, brand_id)
VALUES (
  'brand_name',
  'مِيرَاد',
  'Mirad',
  'ar',
  'mirad'
);

INSERT INTO site_content (key_name, value_ar, value_en, locale, brand_id)
VALUES (
  'welcome_message',
  'مرحباً بكم في متجر مِيرَاد',
  'Welcome to Mirad Store',
  'ar',
  'mirad'
);

INSERT INTO site_content (key_name, value_ar, value_en, locale, brand_id)
VALUES (
  'shipping_policy',
  'سياسة الشحن: يتم الشحن خلال 2-5 أيام عمل',
  'Shipping policy: shipped within 2-5 business days',
  'ar',
  'mirad'
);

INSERT INTO site_content (key_name, value_ar, value_en, locale, brand_id)
VALUES (
  'return_policy',
  'سياسة الإرجاع: يمكن إرجاع المنتج خلال 7 أيام',
  'Return policy: product can be returned within 7 days',
  'ar',
  'mirad'
);

-- Table: banners
-- Section banners for home page (1-10 images per banner, with carousel duration)
-- ============================================================
CREATE TABLE banners (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title_ar VARCHAR(200) NOT NULL,
  title_en VARCHAR(200),
  description_ar TEXT,
  description_en TEXT,
  image_url VARCHAR(255) NOT NULL,
  link_url VARCHAR(255),
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  carousel_duration INTEGER DEFAULT 5000, -- Duration in milliseconds
  brand_id VARCHAR(50) DEFAULT 'mirad',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: catalog_items
-- Products and packages (packets) for the store
-- Products: individual items
-- Packages: bundled offerings
-- ============================================================
CREATE TABLE catalog_items (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  brand_id VARCHAR(50) DEFAULT 'mirad', -- Isolation: 'mirad' or 'dreyyoo'
  name_ar VARCHAR(200) NOT NULL,
  name_en VARCHAR(200),
  description_ar TEXT,
  description_en TEXT,
  type ENUM('product', 'package') DEFAULT 'product', -- 'product' or 'package'
  weight DECIMAL(10, 2), -- Weight in kg or grams
  price DECIMAL(12, 2) NOT NULL,
  compare_at_price DECIMAL(12, 2), -- Original price (for discounts)
  sku VARCHAR(100) UNIQUE,
  stock_quantity INTEGER DEFAULT 0,
  is_available BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  -- Image handling: URL stored; actual images uploaded to R2 later
  image_url VARCHAR(255),
  -- Package-specific fields
  package_items_json JSONB, -- JSON list of included item IDs and quantities
  -- Metadata
  metadata_json JSONB, -- Additional key-value attributes
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default Mirad products (will be populated from seed-mirad.sql)
-- Example structure — seeds will insert actual data

-- Table: stock_notifications
-- "Notify me when available" feature
-- ============================================================
CREATE TABLE stock_notifications (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  catalog_item_id INTEGER REFERENCES catalog_items(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  is_notified BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, catalog_item_id)
);

-- Table: reviews
-- Customer reviews and ratings for products/packages
-- ============================================================
CREATE TABLE reviews (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  catalog_item_id INTEGER REFERENCES catalog_items(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  title_ar VARCHAR(200),
  title_en VARCHAR(200),
  comment_ar TEXT NOT NULL,
  comment_en TEXT,
  is_approved BOOLEAN DEFAULT false, -- Moderator approval required
  is_featured BOOLEAN DEFAULT false, -- Show on home page
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: coupons
-- Discount coupons for orders
-- ============================================================
CREATE TABLE coupons (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name_ar VARCHAR(200) NOT NULL,
  name_en VARCHAR(200),
  type ENUM('percentage', 'fixed') NOT NULL,
  value DECIMAL(12, 2) NOT NULL, -- Discount value or percentage
  min_order_amount DECIMAL(12, 2), -- Minimum order to apply
  max_uses INTEGER, -- Maximum total uses (null = unlimited)
  uses_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMP,
  brand_id VARCHAR(50) DEFAULT 'mirad',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default Mirad coupon
INSERT INTO coupons (code, name_ar, name_en, type, value, brand_id)
VALUES ('WELCOME10', 'كوبون ترحيبي', 'Welcome Coupon', 'percentage', 10, 'mirad');

-- Table: shipping_rates
-- Shipping prices by province/program
-- ============================================================
CREATE TABLE shipping_rates (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  province VARCHAR(100) NOT NULL, -- Province/region name (in Arabic)
  price DECIMAL(12, 2) NOT NULL, -- Shipping price
  is_free_above_amount DECIMAL(12, 2), -- Free shipping above this amount
  is_free BOOLEAN DEFAULT false, -- Free shipping for this province
  brand_id VARCHAR(50) DEFAULT 'mirad',
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Default Mirad shipping rates (example provinces)
INSERT INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id)
VALUES ('الرياض', 15.00, false, NULL, 'mirad');

INSERT INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id)
values ('جدة', 20.00, false, NULL, 'mirad');

INSERT INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id)
values ('المدينة المنورة', 18.00, false, NULL, 'mirad');

INSERT INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id)
values ('الدمام', 22.00, false, NULL, 'mirad');

-- Table: orders
-- Customer orders with full order details
-- ============================================================
CREATE TABLE orders (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  brand_id VARCHAR(50) DEFAULT 'mirad', -- Isolation: 'mirad' or 'dreyyoo'

  -- Order status
  status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',

  -- Payment
  payment_method ENUM('cash_on_delivery', 'wallet', 'mada', 'paypal') DEFAULT 'cash_on_delivery',
  payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',

  -- Totals
  subtotal DECIMAL(12, 2) DEFAULT 0,
  discount_amount DECIMAL(12, 2) DEFAULT 0,
  shipping_amount DECIMAL(12, 2) DEFAULT 0,
  total_amount DECIMAL(12, 2) DEFAULT 0,

  -- Shipping address
  province VARCHAR(100), -- Province for shipping
  city VARCHAR(100),
  address_detail TEXT,
  postal_code VARCHAR(20),

  -- Contact
  customer_name_ar VARCHAR(200) NOT NULL,
  customer_name_en VARCHAR(200),
  customer_phone VARCHAR(50),

  -- Notes
  notes_ar TEXT,
  notes_en TEXT,

  -- Metadata
  coupon_code VARCHAR(50), -- Reference to applied coupon
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

-- Index for brand-based queries
CREATE INDEX idx_brands_brand_id ON brands(brand_id);
CREATE INDEX idx_users_brand_id ON users(brand_id);
CREATE INDEX idx_catalog_items_brand_id ON catalog_items(brand_id);
CREATE INDEX idx_banners_brand_id ON banners(brand_id);
CREATE INDEX idx_shipping_rates_brand_id ON shipping_rates(brand_id);
CREATE INDEX idx_coupons_brand_id ON coupons(brand_id);
CREATE INDEX idx_orders_brand_id ON orders(brand_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_reviews_catalog_item_id ON reviews(catalog_item_id);

-- ============================================================
-- View: active_catalog — View of active items for current brand
-- ============================================================
CREATE VIEW active_catalog AS
SELECT * FROM catalog_items
WHERE is_available = true AND brand_id = CURRENT_SETTING('app.current_brand', default 'mirad');

-- ============================================================
-- Trigger: update brands.updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_brands_updated_at
  BEFORE UPDATE ON brands
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_catalog_items_updated_at
  BEFORE UPDATE ON catalog_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_site_content_updated_at
  BEFORE UPDATE ON site_content
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_banners_updated_at
  BEFORE UPDATE ON banners
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_coupons_updated_at
  BEFORE UPDATE ON coupons
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shipping_rates_updated_at
  BEFORE UPDATE ON shipping_rates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();