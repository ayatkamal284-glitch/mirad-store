/**
 * تحقق محلي من صحة db/schema.sql وdb/seed-mirad.sql والاستعلامات الحرجة
 * عبر Postgres مدمج (PGlite). أداة تطوير اختيارية:
 *   npm install --no-save @electric-sql/pglite
 *   node scripts/validate-sql.mjs
 */
import { readFileSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"

const schema = readFileSync("db/schema.sql", "utf8")
const seed = readFileSync("db/seed-mirad.sql", "utf8")
const db = new PGlite()

async function snapshot(label) {
  const counts = await db.query(`
    SELECT
      (SELECT count(*) FROM catalog_items WHERE brand_id = 'mirad') AS catalog,
      (SELECT count(*) FROM catalog_items WHERE brand_id = 'mirad' AND type = 'product') AS products,
      (SELECT count(*) FROM catalog_items WHERE brand_id = 'mirad' AND type = 'package') AS packages,
      (SELECT count(*) FROM shipping_rates WHERE brand_id = 'mirad') AS provinces,
      (SELECT count(*) FROM reviews WHERE brand_id = 'mirad') AS reviews,
      (SELECT count(*) FROM users WHERE brand_id = 'mirad') AS users,
      (SELECT count(*) FROM coupons WHERE brand_id = 'mirad') AS coupons,
      (SELECT count(*) FROM site_content WHERE brand_id = 'mirad') AS site_content
  `)
  console.log(label, counts.rows[0])
}

await db.exec(schema)
await snapshot("schema only:")
await db.exec(seed)
await snapshot("after seed:")
await db.exec(schema)
await db.exec(seed)
await snapshot("after re-run:")

// ---- استعلامات المتجر العامة (نفس صيغ الـ API) ----
const reviews = await db.query(`
  SELECT r.*, c.name_ar AS item_name, u.full_name_ar AS user_name
  FROM reviews r
  LEFT JOIN catalog_items c ON c.id = r.catalog_item_id
  LEFT JOIN users u ON u.id = r.user_id
  WHERE r.brand_id = 'mirad'
    AND (r.status = 'approved' OR (r.status = 'pending' AND r.is_approved = 1))
  ORDER BY r.created_at DESC
`)
console.log("storefront reviews join:", reviews.rows.length)

// ---- طلب + بنود + عميلة (نفس صيغ order-writes.ts) ----
const order = await db.query(
  `INSERT INTO orders
    (order_number, brand_id, status, payment_method, payment_status,
     subtotal, discount_amount, shipping_amount, total_amount,
     province, city, address_detail, customer_name_ar, customer_phone,
     customer_email, notes_ar, coupon_code, payment_reference, receipt_url,
     created_at, updated_at)
   VALUES ($1, 'mirad', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, NULL, $18, $19)
   ON CONFLICT (brand_id, order_number) DO UPDATE SET
     status = EXCLUDED.status, payment_status = EXCLUDED.payment_status, updated_at = now()
   RETURNING id`,
  ["MRD-TEST-0001", "pending", "cash_on_delivery", "pending", 185, 0, 112, 297,
   "القاهرة", "مدينة نصر", "شارع تجريبي", "عميلة تجريبية", "01107125799",
   "test@mirad.eg", "", null, null, new Date().toISOString(), new Date().toISOString()],
)
const orderId = order.rows[0].id
await db.query(`DELETE FROM order_items WHERE order_id = $1`, [orderId])
await db.query(
  `INSERT INTO order_items
    (order_id, brand_id, catalog_item_id, item_type, name_ar, variant_id,
     variant_label, sku, unit_price, quantity, line_total, free_shipping)
   VALUES ($1, 'mirad',
     (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = $6 LIMIT 1),
     $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
  [orderId, "product", "السدر", "sidr-125", "125 جم", "MIRAD-SIDR-125", 185, 2, 370, 0],
)
await db.query(
  `INSERT INTO customers
    (brand_id, phone, name, email, province, city, address_detail,
     orders_count, total_spent, first_order_at, last_order_at, order_numbers, updated_at)
   SELECT 'mirad', $1, $2, $3, $4, $5, $6,
     stats.orders_count, stats.total_spent, stats.first_order_at, stats.last_order_at,
     stats.order_numbers, now()
   FROM (
     SELECT
       count(*)::int AS orders_count,
       COALESCE(sum(total_amount), 0) AS total_spent,
       min(created_at) AS first_order_at,
       max(created_at) AS last_order_at,
       COALESCE(
         jsonb_agg(order_number ORDER BY created_at DESC)
           FILTER (WHERE order_number IS NOT NULL),
         '[]'::jsonb
       ) AS order_numbers
     FROM orders
     WHERE brand_id = 'mirad'
       AND right(regexp_replace(COALESCE(customer_phone, ''), '[^0-9]', '', 'g'), 10)
         = right(regexp_replace($1, '[^0-9]', '', 'g'), 10)
   ) stats
   ON CONFLICT (brand_id, phone) DO UPDATE SET
     name = EXCLUDED.name,
     orders_count = EXCLUDED.orders_count,
     total_spent = EXCLUDED.total_spent,
     order_numbers = EXCLUDED.order_numbers,
     updated_at = now()`,
  ["01107125799", "عميلة تجريبية", "test@mirad.eg", "القاهرة", "مدينة نصر", "شارع تجريبي"],
)
const customer = await db.query(`SELECT * FROM customers WHERE phone = '01107125799'`)
console.log("customer stats:", {
  orders_count: customer.rows[0].orders_count,
  total_spent: customer.rows[0].total_spent,
  order_numbers: customer.rows[0].order_numbers,
})

// ---- كتالوج: upsert بنفس الصيغة ----
const upserted = await db.query(
  `INSERT INTO catalog_items
    (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price,
     compare_at_price, sku, stock_quantity, is_available, is_featured, image_url,
     package_items_json, metadata_json, sort_order, is_deleted, updated_at)
   VALUES ('mirad', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 0, now())
   ON CONFLICT (brand_id, sku) DO UPDATE SET
     name_ar = EXCLUDED.name_ar, price = EXCLUDED.price,
     metadata_json = EXCLUDED.metadata_json, is_deleted = 0, updated_at = now()
   RETURNING id, name_ar, price`,
  ["السدر المحدّث", null, "وصف", null, "product", null, 190, null, "MIRAD-SIDR-125",
   135, 1, 1, "/images/mirad/sidr.jpg", "[]", '{"tagline":"محدث"}', 0],
)
console.log("catalog upsert:", upserted.rows[0])

// ---- محتوى الصفحات والبانرات والإعدادات والكوبونات ----
await db.query(
  `INSERT INTO page_content (brand_id, page_key, field_key, value_ar)
   VALUES ('mirad', $1, $2, $3)
   ON CONFLICT (brand_id, page_key, field_key)
   DO UPDATE SET value_ar = EXCLUDED.value_ar, updated_at = now()`,
  ["home", "heroTitle", "عنوان جديد"],
)
await db.query(
  `INSERT INTO banners
    (title_ar, description_ar, image_url, link_url, is_active, sort_order,
     carousel_duration, slot, alt_ar, auto_play, brand_id)
   VALUES ($1, $2, $3, $4, 1, $5, $6, $7, $8, $9, 'mirad')`,
  ["بانر", "وصف", "/images/mirad/sidr.jpg", null, 0, 2000, "home", "بانر", 1],
)
await db.query(
  `INSERT INTO store_settings (brand_id, key_name, value_json)
   VALUES ('mirad', 'store_content', $1::jsonb)
   ON CONFLICT (brand_id, key_name)
   DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = now()`,
  [JSON.stringify({ announcementText: "مرحباً" })],
)
await db.query(
  `INSERT INTO admin_sessions (token_hash, user_id, email, role, expires_at)
   VALUES ($1, (SELECT id FROM users WHERE email = 'ayatkamal284@gmail.com'),
           'ayatkamal284@gmail.com', 'super_admin', now() + interval '12 hours')`,
  ["test-token-hash"],
)
const session = await db.query(
  `SELECT u.email, u.role FROM admin_sessions s JOIN users u ON u.id = s.user_id
   WHERE s.token_hash = $1 AND s.expires_at > now()`,
  ["test-token-hash"],
)
console.log("admin session:", session.rows[0])

const final = await db.query(`
  SELECT
    (SELECT count(*) FROM catalog_items WHERE brand_id = 'mirad') AS catalog,
    (SELECT count(*) FROM orders) AS orders,
    (SELECT count(*) FROM order_items) AS order_items,
    (SELECT count(*) FROM customers) AS customers,
    (SELECT count(*) FROM admin_sessions) AS sessions
`)
console.log("final:", final.rows[0])
await db.close()
