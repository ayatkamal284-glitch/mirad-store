/**
 * Database Operations for Mirad Static Store
 * Cloudflare D1-compatible SQL operations with brand_id isolation.
 *
 * Every read/write is scoped by brand_id so that 'mirad' and 'dreyyoo'
 * can share one database without leaking data between them.
 *
 * The helpers below return SQL strings (used by the Cloudflare Pages
 * Functions in /functions). Values are escaped before interpolation.
 */

// Brand ID constant - 'mirad' for current brand, 'dreyyoo' for future expansion
export const BRAND_ID = "mirad"

// Default brand ID for all queries - overridden per-request in production
export const DEFAULT_BRAND_ID = "mirad"

// ============================================================
// SQL value helpers
// ============================================================

/** Escape a single-quoted SQLite string literal. */
const escapeSql = (value: string): string => value.replace(/'/g, "''")

/** Quote a string for SQLite (NULL when value is null/undefined). */
const sqlString = (value: string | null | undefined): string =>
  value === null || value === undefined ? "NULL" : `'${escapeSql(String(value))}'`

/** Emit a number or NULL, never `undefined`. */
const sqlNumber = (value: number | null | undefined): string =>
  value === null || value === undefined || Number.isNaN(value) ? "NULL" : String(value)

/** SQLite stores booleans as 0/1. */
const sqlBool = (value: boolean | null | undefined): string => (value ? "1" : "0")

// ============================================================
// Catalog Items Operations
// ============================================================

export interface CatalogItem {
  id: number
  brand_id: string
  name_ar: string
  name_en: string | null
  description_ar: string | null
  description_en: string | null
  type: "product" | "package"
  weight: number | null
  price: number
  compare_at_price: number | null
  sku: string | null
  stock_quantity: number
  is_available: boolean
  is_featured: boolean
  image_url: string | null
  package_items_json: string | null
  metadata_json: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

// Get catalog items by brand_id (optionally filtered by type)
export const getCatalogItems = (
  brandId: string = DEFAULT_BRAND_ID,
  type?: "product" | "package",
) => `
  SELECT * FROM catalog_items
  WHERE brand_id = ${sqlString(brandId)}
  ${type ? `AND type = ${sqlString(type)}` : ""}
  ORDER BY is_featured DESC, sort_order ASC, id ASC
`

// Get featured catalog items by brand_id
export const getFeaturedCatalogItems = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM catalog_items
  WHERE brand_id = ${sqlString(brandId)} AND is_featured = 1 AND is_available = 1
  ORDER BY sort_order ASC, id ASC
`

// Get single catalog item by id and brand_id
export const getCatalogItemById = (id: number, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM catalog_items
  WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// Create new catalog item
export const createCatalogItem = (
  item: Omit<CatalogItem, "id" | "created_at" | "updated_at">,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  INSERT INTO catalog_items
    (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price,
     compare_at_price, sku, stock_quantity, is_available, is_featured, image_url,
     package_items_json, metadata_json, sort_order, created_at, updated_at)
  VALUES (
    ${sqlString(brandId)}, ${sqlString(item.name_ar)}, ${sqlString(item.name_en)},
    ${sqlString(item.description_ar)}, ${sqlString(item.description_en)},
    ${sqlString(item.type)}, ${sqlNumber(item.weight)}, ${sqlNumber(item.price)},
    ${sqlNumber(item.compare_at_price)}, ${sqlString(item.sku)},
    ${sqlNumber(item.stock_quantity)}, ${sqlBool(item.is_available)}, ${sqlBool(item.is_featured)},
    ${sqlString(item.image_url)}, ${sqlString(item.package_items_json)},
    ${sqlString(item.metadata_json)}, ${sqlNumber(item.sort_order)},
    datetime('now'), datetime('now')
  )
`

// Update catalog item
export const updateCatalogItem = (
  id: number,
  item: Partial<CatalogItem>,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  UPDATE catalog_items SET
    name_ar = ${sqlString(item.name_ar)},
    name_en = ${sqlString(item.name_en)},
    description_ar = ${sqlString(item.description_ar)},
    description_en = ${sqlString(item.description_en)},
    type = ${sqlString(item.type ?? "product")},
    weight = ${sqlNumber(item.weight)},
    price = ${sqlNumber(item.price)},
    compare_at_price = ${sqlNumber(item.compare_at_price)},
    sku = ${sqlString(item.sku)},
    stock_quantity = ${sqlNumber(item.stock_quantity ?? 0)},
    is_available = ${sqlBool(item.is_available)},
    is_featured = ${sqlBool(item.is_featured)},
    image_url = ${sqlString(item.image_url)},
    package_items_json = ${sqlString(item.package_items_json)},
    metadata_json = ${sqlString(item.metadata_json)},
    sort_order = ${sqlNumber(item.sort_order ?? 0)},
    updated_at = datetime('now')
  WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// Delete catalog item
export const deleteCatalogItem = (id: number, brandId: string = DEFAULT_BRAND_ID) => `
  DELETE FROM catalog_items
  WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// Check if SKU exists within the same brand (for create/update validation)
export const checkSkuExists = (
  sku: string,
  excludeId: number = 0,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  SELECT COUNT(*) AS count FROM catalog_items
  WHERE sku = ${sqlString(sku)}
    AND brand_id = ${sqlString(brandId)}
    AND id != ${sqlNumber(excludeId)}
`

// ============================================================
// Reviews Operations
// ============================================================

export interface Review {
  id: number
  brand_id: string
  catalog_item_id: number
  user_id: number | null
  rating: 1 | 2 | 3 | 4 | 5
  title_ar: string | null
  title_en: string | null
  comment_ar: string
  comment_en: string | null
  is_approved: boolean
  is_featured: boolean
  created_at: string
  updated_at: string
}

// Get approved reviews for a catalog item
export const getApprovedReviews = (itemId: number, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM reviews
  WHERE catalog_item_id = ${sqlNumber(itemId)}
    AND brand_id = ${sqlString(brandId)}
    AND is_approved = 1
  ORDER BY is_featured DESC, created_at DESC
`

// Get all reviews for a catalog item (including pending) — admin
export const getAllReviews = (itemId: number, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM reviews
  WHERE catalog_item_id = ${sqlNumber(itemId)} AND brand_id = ${sqlString(brandId)}
  ORDER BY is_featured DESC, is_approved DESC, created_at DESC
`

// Get all reviews for a brand (admin)
export const getReviewsByBrand = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM reviews
  WHERE brand_id = ${sqlString(brandId)}
  ORDER BY is_approved ASC, created_at DESC
`

// Create new review
export const createReview = (
  review: Omit<Review, "id" | "brand_id" | "created_at" | "updated_at">,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  INSERT INTO reviews
    (brand_id, catalog_item_id, user_id, rating, title_ar, title_en, comment_ar,
     comment_en, is_approved, is_featured, created_at, updated_at)
  VALUES (
    ${sqlString(brandId)}, ${sqlNumber(review.catalog_item_id)}, ${sqlNumber(review.user_id)},
    ${sqlNumber(review.rating)}, ${sqlString(review.title_ar)}, ${sqlString(review.title_en)},
    ${sqlString(review.comment_ar)}, ${sqlString(review.comment_en)},
    ${sqlBool(review.is_approved)}, ${sqlBool(review.is_featured)},
    datetime('now'), datetime('now')
  )
`

// Approve review
export const approveReview = (reviewId: number, brandId: string = DEFAULT_BRAND_ID) => `
  UPDATE reviews SET is_approved = 1, updated_at = datetime('now')
  WHERE id = ${sqlNumber(reviewId)} AND brand_id = ${sqlString(brandId)}
`

// Reject/Delete review
export const rejectReview = (reviewId: number, brandId: string = DEFAULT_BRAND_ID) => `
  DELETE FROM reviews
  WHERE id = ${sqlNumber(reviewId)} AND brand_id = ${sqlString(brandId)}
`

// Toggle featured status
export const toggleFeatured = (reviewId: number, brandId: string = DEFAULT_BRAND_ID) => `
  UPDATE reviews
  SET is_featured = CASE WHEN is_featured = 1 THEN 0 ELSE 1 END, updated_at = datetime('now')
  WHERE id = ${sqlNumber(reviewId)} AND brand_id = ${sqlString(brandId)}
`

// ============================================================
// Coupons Operations
// ============================================================

export interface Coupon {
  id: number
  code: string
  name_ar: string
  name_en: string | null
  type: "percentage" | "fixed"
  value: number
  min_order_amount: number | null
  max_uses: number | null
  uses_count: number
  is_active: boolean
  expires_at: string | null
  brand_id: string
  created_at: string
  updated_at: string
}

// Get active (and non-expired) coupons by brand
export const getActiveCoupons = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM coupons
  WHERE brand_id = ${sqlString(brandId)}
    AND is_active = 1
    AND (expires_at IS NULL OR expires_at > datetime('now'))
    AND (max_uses IS NULL OR uses_count < max_uses)
  ORDER BY created_at DESC
`

// Get coupon by code and brand
export const getCouponByCode = (code: string, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM coupons
  WHERE code = ${sqlString(code)} AND brand_id = ${sqlString(brandId)}
`

// Create new coupon
export const createCoupon = (coupon: Omit<Coupon, "id" | "created_at" | "updated_at">) => `
  INSERT INTO coupons
    (code, name_ar, name_en, type, value, min_order_amount, max_uses, uses_count,
     is_active, expires_at, brand_id, created_at, updated_at)
  VALUES (
    ${sqlString(coupon.code)}, ${sqlString(coupon.name_ar)}, ${sqlString(coupon.name_en)},
    ${sqlString(coupon.type)}, ${sqlNumber(coupon.value)}, ${sqlNumber(coupon.min_order_amount)},
    ${sqlNumber(coupon.max_uses)}, ${sqlNumber(coupon.uses_count ?? 0)},
    ${sqlBool(coupon.is_active)}, ${sqlString(coupon.expires_at)},
    ${sqlString(coupon.brand_id || DEFAULT_BRAND_ID)}, datetime('now'), datetime('now')
  )
`

// Update coupon — brand scoped
export const updateCoupon = (
  id: number,
  coupon: Partial<Coupon>,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  UPDATE coupons SET
    code = ${sqlString(coupon.code)},
    name_ar = ${sqlString(coupon.name_ar)},
    name_en = ${sqlString(coupon.name_en)},
    type = ${sqlString(coupon.type ?? "percentage")},
    value = ${sqlNumber(coupon.value)},
    min_order_amount = ${sqlNumber(coupon.min_order_amount)},
    max_uses = ${sqlNumber(coupon.max_uses)},
    is_active = ${sqlBool(coupon.is_active)},
    expires_at = ${sqlString(coupon.expires_at)},
    updated_at = datetime('now')
  WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// Delete coupon — brand scoped
export const deleteCoupon = (id: number, brandId: string = DEFAULT_BRAND_ID) => `
  DELETE FROM coupons WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// Increment coupon usage count — brand scoped
export const incrementCouponUsage = (code: string, brandId: string = DEFAULT_BRAND_ID) => `
  UPDATE coupons
  SET uses_count = uses_count + 1, updated_at = datetime('now')
  WHERE code = ${sqlString(code)} AND brand_id = ${sqlString(brandId)}
`

// ============================================================
// Shipping Rates Operations
// ============================================================

export interface ShippingRate {
  id: number
  province: string
  price: number
  is_free: boolean
  is_free_above_amount: number | null
  brand_id: string
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

// Get shipping rates by brand
export const getShippingRates = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM shipping_rates
  WHERE brand_id = ${sqlString(brandId)} AND is_active = 1
  ORDER BY sort_order ASC
`

// Get shipping rate by province and brand
export const getShippingRateByProvince = (
  province: string,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  SELECT * FROM shipping_rates
  WHERE province = ${sqlString(province)} AND brand_id = ${sqlString(brandId)}
`

// Create shipping rate
export const createShippingRate = (
  rate: Omit<ShippingRate, "id" | "created_at" | "updated_at">,
) => `
  INSERT INTO shipping_rates
    (brand_id, province, price, is_free, is_free_above_amount, is_active, sort_order,
     created_at, updated_at)
  VALUES (
    ${sqlString(rate.brand_id || DEFAULT_BRAND_ID)}, ${sqlString(rate.province)},
    ${sqlNumber(rate.price)}, ${sqlBool(rate.is_free)},
    ${sqlNumber(rate.is_free_above_amount)}, ${sqlBool(rate.is_active)},
    ${sqlNumber(rate.sort_order)}, datetime('now'), datetime('now')
  )
`

// Update shipping rate — brand scoped
export const updateShippingRate = (
  id: number,
  rate: Partial<ShippingRate>,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  UPDATE shipping_rates SET
    province = ${sqlString(rate.province)},
    price = ${sqlNumber(rate.price ?? 0)},
    is_free = ${sqlBool(rate.is_free)},
    is_free_above_amount = ${sqlNumber(rate.is_free_above_amount)},
    is_active = ${sqlBool(rate.is_active)},
    sort_order = ${sqlNumber(rate.sort_order ?? 0)},
    updated_at = datetime('now')
  WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// Delete shipping rate — brand scoped
export const deleteShippingRate = (id: number, brandId: string = DEFAULT_BRAND_ID) => `
  DELETE FROM shipping_rates WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// ============================================================
// Site Content Operations
// ============================================================

export interface SiteContent {
  id: number
  key_name: string
  value_ar: string
  value_en: string | null
  locale: "ar" | "en"
  brand_id: string
  updated_at: string
}

// Get site content by key and brand
export const getSiteContent = (keyName: string, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM site_content
  WHERE key_name = ${sqlString(keyName)} AND brand_id = ${sqlString(brandId)}
`

// Get all site content by brand
export const getAllSiteContent = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM site_content
  WHERE brand_id = ${sqlString(brandId)}
  ORDER BY key_name ASC
`

// Update or insert site content (unique per brand + key)
export const upsertSiteContent = (content: Omit<SiteContent, "id" | "updated_at">) => `
  INSERT INTO site_content (key_name, value_ar, value_en, locale, brand_id, updated_at)
  VALUES (
    ${sqlString(content.key_name)}, ${sqlString(content.value_ar)},
    ${sqlString(content.value_en)}, ${sqlString(content.locale)},
    ${sqlString(content.brand_id || DEFAULT_BRAND_ID)}, datetime('now')
  )
  ON CONFLICT(brand_id, key_name) DO UPDATE SET
    value_ar = excluded.value_ar,
    value_en = excluded.value_en,
    locale = excluded.locale,
    updated_at = datetime('now')
`

// ============================================================
// Banners Operations
// ============================================================

export interface Banner {
  id: number
  title_ar: string
  title_en: string | null
  description_ar: string | null
  description_en: string | null
  image_url: string
  link_url: string | null
  is_active: boolean
  sort_order: number
  carousel_duration: number
  brand_id: string
  created_at: string
}

// Get active banners for a brand (ordered for the carousel)
export const getBanners = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM banners
  WHERE brand_id = ${sqlString(brandId)} AND is_active = 1
  ORDER BY sort_order ASC, id ASC
`

// Create banner
export const createBanner = (banner: Omit<Banner, "id" | "created_at">) => `
  INSERT INTO banners
    (title_ar, title_en, description_ar, description_en, image_url, link_url,
     is_active, sort_order, carousel_duration, brand_id, created_at)
  VALUES (
    ${sqlString(banner.title_ar)}, ${sqlString(banner.title_en)},
    ${sqlString(banner.description_ar)}, ${sqlString(banner.description_en)},
    ${sqlString(banner.image_url)}, ${sqlString(banner.link_url)},
    ${sqlBool(banner.is_active)}, ${sqlNumber(banner.sort_order)},
    ${sqlNumber(banner.carousel_duration ?? 5000)},
    ${sqlString(banner.brand_id || DEFAULT_BRAND_ID)}, datetime('now')
  )
`

// Update banner — brand scoped
export const updateBanner = (
  id: number,
  banner: Partial<Banner>,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  UPDATE banners SET
    title_ar = ${sqlString(banner.title_ar)},
    title_en = ${sqlString(banner.title_en)},
    description_ar = ${sqlString(banner.description_ar)},
    description_en = ${sqlString(banner.description_en)},
    image_url = ${sqlString(banner.image_url)},
    link_url = ${sqlString(banner.link_url)},
    is_active = ${sqlBool(banner.is_active)},
    sort_order = ${sqlNumber(banner.sort_order ?? 0)},
    carousel_duration = ${sqlNumber(banner.carousel_duration ?? 5000)}
  WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// Delete banner — brand scoped
export const deleteBanner = (id: number, brandId: string = DEFAULT_BRAND_ID) => `
  DELETE FROM banners WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// ============================================================
// Users Operations (for auth)
// ============================================================

export interface DBUser {
  id: number
  email: string
  /** تجزئة PBKDF2-SHA256 — لا تُخزَّن كلمات مرور نصية. */
  password_hash: string | null
  password_salt: string | null
  password_iterations: number | null
  password_set_at: string | null
  role: "customer" | "guest" | "admin" | "moderator" | "super_admin"
  brand_id: string
  full_name_ar: string
  full_name_en: string | null
  phone: string | null
  is_email_verified: boolean
  last_login_at: string | null
  created_at: string
  updated_at: string
}

// Get user by email and brand
export const getUserByEmail = (email: string, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM users
  WHERE email = ${sqlString(email)} AND brand_id = ${sqlString(brandId)}
`

// Create new user (customer record is created automatically on guest checkout)
export const createUser = (user: Omit<DBUser, "id" | "created_at" | "updated_at">) => `
  INSERT INTO users
    (brand_id, full_name_ar, full_name_en, email, password_hash, password_salt,
     password_iterations, password_set_at, phone, role, is_email_verified,
     last_login_at, created_at, updated_at)
  VALUES (
    ${sqlString(user.brand_id || DEFAULT_BRAND_ID)}, ${sqlString(user.full_name_ar)},
    ${sqlString(user.full_name_en)}, ${sqlString(user.email)},
    ${sqlString(user.password_hash)}, ${sqlString(user.password_salt)},
    ${sqlNumber(user.password_iterations)}, ${sqlString(user.password_set_at)},
    ${sqlString(user.phone)}, ${sqlString(user.role)},
    ${sqlBool(user.is_email_verified)}, ${sqlString(user.last_login_at)},
    datetime('now'), datetime('now')
  )
`

// تثبيت تجزئة كلمة المرور عند أول دخول — لا تُخزَّن كلمة المرور النصية أبداً
export const setUserPasswordHash = (
  userId: number,
  passwordHash: string,
  passwordSalt: string,
  iterations: number,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  UPDATE users
  SET password_hash = ${sqlString(passwordHash)},
      password_salt = ${sqlString(passwordSalt)},
      password_iterations = ${sqlNumber(iterations)},
      password_set_at = datetime('now'),
      updated_at = datetime('now')
  WHERE id = ${sqlNumber(userId)} AND brand_id = ${sqlString(brandId)}
`

// تعديل دور حساب إداري — الحساب الأساسي يبقى super_admin في طبقة الواجهة
export const updateUserRole = (
  userId: number,
  role: DBUser["role"],
  brandId: string = DEFAULT_BRAND_ID,
) => `
  UPDATE users
  SET role = ${sqlString(role)}, updated_at = datetime('now')
  WHERE id = ${sqlNumber(userId)} AND brand_id = ${sqlString(brandId)}
`

// Update user login time — brand scoped
export const updateUserLogin = (userId: number, brandId: string = DEFAULT_BRAND_ID) => `
  UPDATE users SET last_login_at = datetime('now'), updated_at = datetime('now')
  WHERE id = ${sqlNumber(userId)} AND brand_id = ${sqlString(brandId)}
`

// Get customers (non-admin users) for a brand — admin
export const getCustomers = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM users
  WHERE brand_id = ${sqlString(brandId)} AND role IN ('customer', 'guest')
  ORDER BY created_at DESC
`

// ============================================================
// Orders Operations
// ============================================================

export interface Order {
  id: number
  user_id: number | null
  brand_id: string
  status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"
  payment_method: "cash_on_delivery" | "wallet" | "mada" | "paypal"
  payment_status: "pending" | "paid" | "failed" | "refunded"
  subtotal: number
  discount_amount: number
  shipping_amount: number
  total_amount: number
  province: string | null
  city: string | null
  address_detail: string | null
  postal_code: string | null
  customer_name_ar: string
  customer_name_en: string | null
  customer_phone: string | null
  customer_email: string | null
  notes_ar: string | null
  notes_en: string | null
  coupon_code: string | null
  payment_reference: string | null
  receipt_url: string | null
  created_at: string
  updated_at: string
  completed_at: string | null
}

// Get orders by brand and status
export const getOrdersByBrand = (brandId: string = DEFAULT_BRAND_ID, status?: string) => `
  SELECT * FROM orders
  WHERE brand_id = ${sqlString(brandId)}
  ${status ? `AND status = ${sqlString(status)}` : ""}
  ORDER BY created_at DESC
`

// Get order by id and brand
export const getOrderById = (id: number, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM orders
  WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// ============================================================
// Order Items Operations — بنود الطلب
// ============================================================

export interface OrderItem {
  id: number
  order_id: number
  brand_id: string
  catalog_item_id: number | null
  item_type: "product" | "package"
  name_ar: string
  variant_id: string | null
  variant_label: string | null
  sku: string | null
  unit_price: number
  quantity: number
  line_total: number
  free_shipping: boolean
  created_at: string
}

// Get the line items of an order — brand scoped
export const getOrderItems = (orderId: number, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM order_items
  WHERE order_id = ${sqlNumber(orderId)} AND brand_id = ${sqlString(brandId)}
  ORDER BY id ASC
`

// Add a single line item to an order
export const createOrderItem = (item: Omit<OrderItem, "id" | "created_at">) => `
  INSERT INTO order_items
    (order_id, brand_id, catalog_item_id, item_type, name_ar, variant_id,
     variant_label, sku, unit_price, quantity, line_total, free_shipping, created_at)
  VALUES (
    ${sqlNumber(item.order_id)}, ${sqlString(item.brand_id || DEFAULT_BRAND_ID)},
    ${sqlNumber(item.catalog_item_id)}, ${sqlString(item.item_type)},
    ${sqlString(item.name_ar)}, ${sqlString(item.variant_id)},
    ${sqlString(item.variant_label)}, ${sqlString(item.sku)},
    ${sqlNumber(item.unit_price)}, ${sqlNumber(item.quantity)},
    ${sqlNumber(item.line_total)}, ${sqlBool(item.free_shipping)}, datetime('now')
  )
`

// Create new order
export const createOrder = (order: Omit<Order, "id" | "created_at" | "updated_at">) => `
  INSERT INTO orders
    (brand_id, user_id, status, payment_method, payment_status, subtotal,
     discount_amount, shipping_amount, total_amount, province, city, address_detail,
     postal_code, customer_name_ar, customer_name_en, customer_phone, customer_email,
     notes_ar, notes_en, coupon_code, payment_reference, receipt_url, created_at, updated_at)
  VALUES (
    ${sqlString(order.brand_id || DEFAULT_BRAND_ID)}, ${sqlNumber(order.user_id)},
    ${sqlString(order.status)}, ${sqlString(order.payment_method)},
    ${sqlString(order.payment_status)}, ${sqlNumber(order.subtotal)},
    ${sqlNumber(order.discount_amount)}, ${sqlNumber(order.shipping_amount)},
    ${sqlNumber(order.total_amount)}, ${sqlString(order.province)},
    ${sqlString(order.city)}, ${sqlString(order.address_detail)},
    ${sqlString(order.postal_code)}, ${sqlString(order.customer_name_ar)},
    ${sqlString(order.customer_name_en)}, ${sqlString(order.customer_phone)},
    ${sqlString(order.customer_email)}, ${sqlString(order.notes_ar)}, ${sqlString(order.notes_en)},
    ${sqlString(order.coupon_code)}, ${sqlString(order.payment_reference)},
    ${sqlString(order.receipt_url)}, datetime('now'), datetime('now')
  )
`

// Update order status — brand scoped
export const updateOrderStatus = (
  id: number,
  status: Order["status"],
  brandId: string = DEFAULT_BRAND_ID,
) => `
  UPDATE orders SET
    status = ${sqlString(status)},
    completed_at = CASE WHEN ${sqlString(status)} = 'delivered' THEN datetime('now') ELSE completed_at END,
    updated_at = datetime('now')
  WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// ============================================================
// Stock Notifications Operations ("أعلمني عند التوفر")
// ============================================================

export interface StockNotification {
  id: number
  brand_id: string
  user_id: number | null
  catalog_item_id: number
  email: string
  is_notified: boolean
  created_at: string
}

// Get pending notifications for a catalog item — admin
export const getStockNotifications = (
  itemId: number,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  SELECT * FROM stock_notifications
  WHERE catalog_item_id = ${sqlNumber(itemId)} AND brand_id = ${sqlString(brandId)}
  ORDER BY created_at DESC
`

// Subscribe an email to "notify me when available"
export const createStockNotification = (
  catalogItemId: number,
  email: string,
  userId: number | null = null,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  INSERT INTO stock_notifications (brand_id, user_id, catalog_item_id, email, is_notified, created_at)
  VALUES (
    ${sqlString(brandId)}, ${sqlNumber(userId)}, ${sqlNumber(catalogItemId)},
    ${sqlString(email)}, 0, datetime('now')
  )
  ON CONFLICT(brand_id, catalog_item_id, email) DO NOTHING
`

// Mark notification as sent
export const markStockNotificationSent = (
  id: number,
  brandId: string = DEFAULT_BRAND_ID,
) => `
  UPDATE stock_notifications SET is_notified = 1
  WHERE id = ${sqlNumber(id)} AND brand_id = ${sqlString(brandId)}
`

// ============================================================
// Brands Operations
// ============================================================

export interface Brand {
  id: number
  name_ar: string
  name_en: string | null
  logo_url: string | null
  description_ar: string | null
  description_en: string | null
  is_active: boolean
  sort_order: number
  brand_id: string
  created_at: string
  updated_at: string
}

// Get brand by brand_id
export const getBrandById = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM brands WHERE brand_id = ${sqlString(brandId)}
`

// ============================================================
// Permission & RBAC Operations
// ============================================================

export type UserRole = "super_admin" | "moderator" | "customer" | "guest"

export type Permission =
  | "view_dashboard"
  | "view_orders"
  | "view_customers"
  | "update_order_status"
  | "manage_admins"
  | "financial_settings"
  | "print_invoice"
  | "print_shipping_label"

export const permissionRequirements: Record<Permission, UserRole[]> = {
  view_dashboard: ["super_admin", "moderator"],
  view_orders: ["super_admin", "moderator"],
  view_customers: ["super_admin", "moderator"],
  update_order_status: ["super_admin", "moderator"],
  manage_admins: ["super_admin"],
  financial_settings: ["super_admin"],
  print_invoice: ["super_admin", "moderator"],
  print_shipping_label: ["super_admin", "moderator"],
}

// Check if role has permission
export const checkPermission = (role: UserRole, permission: Permission): boolean => {
  const allowedRoles = permissionRequirements[permission] ?? []
  return allowedRoles.includes(role)
}

// Get all permissions for a role
export const getPermissionsForRole = (role: UserRole): Permission[] => {
  const permissions: Permission[] = []
  for (const perm of Object.keys(permissionRequirements) as Permission[]) {
    if (permissionRequirements[perm].includes(role)) {
      permissions.push(perm)
    }
  }
  return permissions
}

// Moderator restrictions - what moderator CANNOT do
export const MODERATOR_RESTRICTIONS = {
  cannotAccess: ["manage_admins", "financial_settings"],
  canAccess: [
    "view_dashboard",
    "view_orders",
    "view_customers",
    "update_order_status",
    "print_invoice",
    "print_shipping_label",
  ],
}

// Super Admin has full access
export const SUPER_ADMIN_ROLE = "super_admin"
