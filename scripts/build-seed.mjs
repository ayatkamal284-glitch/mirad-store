import { readFileSync, writeFileSync } from "node:fs"

const file = "db/seed-mirad.sqlite.sql"
let src = readFileSync(file, "utf8")

src = src.replace(
  /INSERT OR REPLACE INTO brands \(id, name_ar, name_en, logo_url, description_ar, brand_id, sort_order\)\r?\nVALUES \(1, /,
  "INSERT INTO brands (name_ar, name_en, logo_url, description_ar, brand_id, sort_order)\nVALUES (",
)
src = src.replace(
  "        'mirad', 1);",
  "        'mirad', 1)\nON CONFLICT (brand_id) DO UPDATE SET name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, logo_url = EXCLUDED.logo_url, description_ar = EXCLUDED.description_ar, sort_order = EXCLUDED.sort_order;",
)

src = src.replaceAll("INSERT OR REPLACE INTO catalog_items", "INSERT INTO catalog_items")
const catalogConflict =
  "ON CONFLICT (brand_id, sku) DO UPDATE SET name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, description_ar = EXCLUDED.description_ar, description_en = EXCLUDED.description_en, type = EXCLUDED.type, weight = EXCLUDED.weight, price = EXCLUDED.price, compare_at_price = EXCLUDED.compare_at_price, stock_quantity = EXCLUDED.stock_quantity, is_available = EXCLUDED.is_available, is_featured = EXCLUDED.is_featured, image_url = EXCLUDED.image_url, package_items_json = EXCLUDED.package_items_json, metadata_json = EXCLUDED.metadata_json, sort_order = EXCLUDED.sort_order, updated_at = now();"
src = src.replace(/\r?\n   9\);/, `\n   9)\n${catalogConflict}`)
src = src.replace(/\r?\n   13\);/, `\n   13)\n${catalogConflict}`)

src = src.replace("INSERT OR REPLACE INTO coupons", "INSERT INTO coupons")
src = src.replace(
  "('SAVE50', 'وفر 50 جنيهاً', 'Save 50 EGP', 'fixed', 50, 500.00, NULL, 1, 'mirad');",
  "('SAVE50', 'وفر 50 جنيهاً', 'Save 50 EGP', 'fixed', 50, 500.00, NULL, 1, 'mirad')\nON CONFLICT (brand_id, code) DO UPDATE SET name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, type = EXCLUDED.type, value = EXCLUDED.value, min_order_amount = EXCLUDED.min_order_amount, max_uses = EXCLUDED.max_uses, is_active = EXCLUDED.is_active, updated_at = now();",
)

src = src.replace("INSERT OR REPLACE INTO site_content", "INSERT INTO site_content")
src = src.replaceAll("datetime('now')", "now()")
src = src.replace(
  "'ar', 'mirad', now());",
  "'ar', 'mirad', now())\nON CONFLICT (brand_id, key_name) DO UPDATE SET value_ar = EXCLUDED.value_ar, value_en = EXCLUDED.value_en, locale = EXCLUDED.locale, updated_at = now();",
)

src = src.replaceAll("INSERT OR IGNORE INTO users", "INSERT INTO users")
src = src.replace(
  "'super_admin', 1, 'mirad');",
  "'super_admin', 1, 'mirad') ON CONFLICT (brand_id, email) DO NOTHING;",
)
src = src.replace(
  "'mai@mirad.eg', NULL, NULL, 'customer', 1, 'mirad');",
  "'mai@mirad.eg', NULL, NULL, 'customer', 1, 'mirad') ON CONFLICT (brand_id, email) DO NOTHING;",
)

const header = `-- ============================================================
-- Seed Data for Mirad — Neon Postgres
-- نسخة Postgres من db/seed-mirad.sqlite.sql (نفس البيانات).
-- قابل لإعادة التشغيل عبر ON CONFLICT على المفاتيح الطبيعية.
-- ============================================================

BEGIN;

`
const footer = `
COMMIT;
`
writeFileSync("db/seed-mirad.sql", header + src + footer)
console.log("written db/seed-mirad.sql")
