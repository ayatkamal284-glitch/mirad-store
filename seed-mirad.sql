-- ============================================================
-- Seed Data for Mirad (مِيرَاد)
-- Populates initial products, users, and reference data
-- ============================================================

-- Ensure mirad brand exists
INSERT INTO brands (name_ar, name_en, logo_url, description_ar, brand_id, sort_order)
VALUES ('مِيرَاد', 'Mirad', '/images/mirad/logo-mirad.jpg', 'متجر مِيرَاد للمنتجات والحنا والباكدجات', 'mirad', 1)
ON CONFLICT DO NOTHING;

-- Sample Mirad products (products and packages)
-- Products are individual items; packages are bundled offerings
-- Image URLs reference public/images/mirad/; actual product images to be uploaded to R2 later

-- Product: Henna Package
INSERT INTO catalog_items (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price, sku, stock_quantity, is_available, is_featured, image_url, metadata_json)
VALUES (
  'mirad',
  'باكدغة الحنا الكبيرة',
  'Large Henna Packet',
  'باكدغة حنا كبيرة متعددة الاستخدامات للمناسبات',
  'Large multi-use henna packet for occasions',
  'package',
  0.25,
  45.00,
  'HENNA-LARGE-001',
  100,
  true,
  '/images/mirad/henna-large.jpg',
  '{"ingredients": ["henna", "lemon", "essential oils"], "usage": "hands_feet"}'
);

-- Product: Henna Small
INSERT INTO catalog_items (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price, sku, stock_quantity, is_available, is_featured, image_url, metadata_json)
VALUES (
  'mirad',
  'باكدغة الحنا الصغيرة',
  'Small Henna Packet',
  'باكدغة حنا صغيرة للاستخدام الشخصي',
  'Small personal henna packet',
  'product',
  0.10,
  25.00,
  'HENNA-SMALL-001',
  200,
  true,
  '/images/mirad/henna-small.jpg',
  '{"ingredients": ["henna", "lemon"], "usage": "hands"}'
);

-- Product: Jade (الجواشا) - Sample product from existing folder
INSERT INTO catalog_items (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price, sku, stock_quantity, is_available, is_featured, image_url, metadata_json)
VALUES (
  'mirad',
  'جواشة مِيرَاد Premium',
  'Mirad Premium Joiya',
  'جواشة مِيرَاد Premium من الخامات الأصلية',
  'Mirad Premium Joiya from original materials',
  'product',
  0.50,
  120.00,
  'JOWA-SH-PREM-001',
  50,
  true,
  '/images/mirad/jowah-premium.jpg',
  '{"material": "original_cloth", "colors": ["black", "white"], "occasions": ["wedding", "daily"]}'
);

-- Product: Musk (المشاط البنى) - Sample product
INSERT INTO catalog_items (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price, sku, stock_quantity, is_available, is_featured, image_url, metadata_json)
VALUES (
  'mirad',
  'المشاط البنى Eau de Parfum',
  'Mashat Al-Bine Eau de Parfum',
  'عطر مطوَّر من أجود المكونات',
  'Perfume developed from finest ingredients',
  'product',
  0.05,
  85.00,
  'MUSK-BINI-001',
  75,
  true,
  '/images/mirad/mashat-green.webp',
  '{"fragrance_family": "woody", "notes": ["oud", "amber", "musk"]}'
);

-- Product: Saffron (تاج الأعشاب) - Sample product
INSERT INTO catalog_items (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price, sku, stock_quantity, is_available, is_featured, image_url, metadata_json)
VALUES (
  'mirad',
  'تاج الأعشاب herbal bundle',
  'Taj Al-Abras Herbal Bundle',
  'مجموعة أعشاب للطبخ والعلاج',
  'Herbal bundle for cooking and therapy',
  'package',
  0.75,
  60.00,
  'TAJ-HERB-001',
  80,
  true,
  '/images/mirad/zait.jpg',
  '{"herbs": ["thyme", "oregano", "saffron"], "usage": "cooking_tea"}'
);

-- Product: Henna (الحنة) - Sample product
INSERT INTO catalog_items (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price, sku, stock_quantity, is_available, is_featured, image_url, metadata_json)
VALUES (
  'mirad',
  'حنة ناعمة ناعمة',
  'Soft Henna',
  'حنة ناعمة للجسم والشعر',
  'Soft henna for body and hair',
  'product',
  0.15,
  30.00,
  'HENNA-SOFT-001',
  150,
  true,
  '/images/mirad/logo-mirad.jpg',
  '{"color": "brown", "usage": "body_hair"}'
);

-- Sample coupons
INSERT INTO coupons (code, name_ar, name_en, type, value, min_order_amount, is_active, brand_id)
VALUES (
  'WELCOME10',
  'كوبون ترحيبي',
  'Welcome Coupon',
  'percentage',
  10,
  50.00,
  true,
  'mirad'
);

INSERT INTO coupons (code, name_ar, name_en, type, value, is_active, brand_id)
VALUES (
  'SAVE5',
  'وفر 5 ريالات',
  'Save 5 Rials',
  'fixed',
  5,
  true,
  'mirad'
);

-- Shipping rates for Mirad (provinces)
INSERT INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id, sort_order)
VALUES ('الرياض', 15.00, false, NULL, 'mirad', 1);

INSERT INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id, sort_order)
VALUES ('جدة', 20.00, false, NULL, 'mirad', 2);

INSERT INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id, sort_order)
VALUES ('المدينة المنورة', 18.00, false, NULL, 'mirad', 3);

INSERT INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id, sort_order)
VALUES ('الدمام', 22.00, false, NULL, 'mirad', 4);

INSERT INTO shipping_rates (province, price, is_free, is_free_above_amount, brand_id, sort_order)
VALUES ('مكة المكرمة', 25.00, true, 150.00, 'mirad', 5);

-- Site content updates
INSERT INTO site_content (key_name, value_ar, value_en, locale, brand_id, updated_at)
VALUES (
  'about_us',
  'حولنا: متجر مِيرَاد يقدم أجود منتجات الحنا والعطور والباكدجات منذ سنوات.',
  'About Us: Mirad store has been providing the finest henna, perfumes, and packets for years.',
  'ar',
  'mirad',
  CURRENT_TIMESTAMP
);

INSERT INTO site_content (key_name, value_ar, value_en, locale, brand_id, updated_at)
VALUES (
  'contact_info',
  'للاستفسارات: info@mirad.sa | واتساب: +966 50 123 4567',
  'Inquiries: info@mirad.sa | WhatsApp: +966 50 123 4567',
  'ar',
  'mirad',
  CURRENT_TIMESTAMP
);

-- Default admin user (Super Admin)
-- Password hash should be set securely in production; here using a placeholder
INSERT INTO users (full_name_ar, full_name_en, email, password_hash, role, is_email_verified, brand_id)
VALUES (
  'المدير العام',
  'General Admin',
  'admin@mirad.sa',
  '$2b$10$ placeholder_hash_should_be_replaced ',
  'admin',
  true,
  'mirad'
);

-- Seed a regular customer
INSERT INTO users (full_name_ar, full_name_en, email, password_hash, role, is_email_verified, brand_id)
VALUES (
  'عميلة تجريبية',
  'Test Customer',
  'customer@mirad.sa',
  '$2b$10$ placeholder_hash_should_be_replaced ',
  'customer',
  true,
  'mirad'
);

-- Sample reviews (pending approval)
INSERT INTO reviews (catalog_item_id, user_id, rating, title_ar, title_en, comment_ar, comment_en, is_approved, is_featured)
VALUES (
  1, -- Henna Large packet
  1, -- admin user
  5,
  'باكدغة ممتازة',
  'Excellent Packet',
  'باكدغة حنا رائعة وكانت نتيجة رائعة',
  'Excellent henna packet with great results',
  true,
  true
);

INSERT INTO reviews (catalog_item_id, user_id, rating, title_ar, title_en, comment_ar, comment_en, is_approved, is_featured)
VALUES (
  2, -- Henna Small
  2, -- customer
  4,
  'جودة عالية',
  'High Quality',
  'جودة عالية وأسعار مناسبة',
  'High quality and reasonable prices',
  true,
  false
);

-- Stock notifications template (empty — users will subscribe via UI)
-- No records inserted; UI will create notifications when users request "notify me"

-- End of seed data