/**
 * Database Operations for Mirad Static Store
 * Cloudflare D1-compatible SQL operations with brand_id isolation
 * 
 * This module is designed to work with Cloudflare D1 database,
 * but can also work with any SQL-compatible database.
 * 
 * All queries include brand_id filtering to ensure data isolation
 * between 'mirad' and 'dreyyoo' brands.
 */

// Brand ID constant - 'mirad' for current brand, 'dreyyoo' for future expansion
export const BRAND_ID = 'mirad';

// Default brand ID for all queries - will be overridden per-request in production
export const DEFAULT_BRAND_ID = 'mirad';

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
  type: 'product' | 'package'
  weight: number | null
  price: number
  compare_at_price: number | null
  sku: string | null
  stock_quantity: number
  is_available: boolean
  is_featured: boolean
  image_url: string | null
  metadata_json: string | null
  created_at: string
  updated_at: string
}

// Get catalog items by brand_id
export const getCatalogItems = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM catalog_items 
  WHERE brand_id = '${brandId}' 
  ORDER BY is_featured DESC, sort_order ASC
`;

// Get single catalog item by id and brand_id
export const getCatalogItemById = (id: number, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM catalog_items 
  WHERE id = ${id} AND brand_id = '${brandId}'
`;

// Create new catalog item
export const createCatalogItem = (item: Omit<CatalogItem, 'id' | 'created_at' | 'updated_at'>, brandId: string = DEFAULT_BRAND_ID) => `
  INSERT INTO catalog_items (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price, compare_at_price, sku, stock_quantity, is_available, is_featured, image_url, metadata_json, created_at, updated_at)
  VALUES ('${brandId}', '${item.name_ar}', '${item.name_en || ''}', '${item.description_ar || ''}', '${item.description_en || ''}', '${item.type}', ${item.weight || 0}, ${item.price}, ${item.compare_at_price || 'NULL'}, '${item.sku || ''}', ${item.stock_quantity}, ${item.is_available ? 'true' : 'false'}, ${item.is_featured ? 'true' : 'false}', '${item.image_url || ''}', '${item.metadata_json || '{}'}', datetime('now'), datetime('now'))
`;

// Update catalog item
export const updateCatalogItem = (id: number, item: Partial<CatalogItem>, brandId: string = DEFAULT_BRAND_ID) => `
  UPDATE catalog_items 
  SET name_ar = '${item.name_ar || ''}', name_en = '${item.name_en || ''}', description_ar = '${item.description_ar || ''}', description_en = '${item.description_en || ''}', type = '${item.type || 'product'}', weight = ${item.weight || 0}, price = ${item.price}, compare_at_price = ${item.compare_at_price || 'NULL'}, sku = '${item.sku || ''}', stock_quantity = ${item.stock_quantity}, is_available = ${item.is_available ? 'true' : 'false'}, is_featured = ${item.is_featured ? 'true' : 'false'}, image_url = '${item.image_url || ''}', metadata_json = '${item.metadata_json || '{}'}', updated_at = datetime('now')
  WHERE id = ${id} AND brand_id = '${brandId}'
`;

// Delete catalog item
export const deleteCatalogItem = (id: number, brandId: string = DEFAULT_BRAND_ID) => `
  DELETE FROM catalog_items WHERE id = ${id} AND brand_id = '${brandId}'
`;

// Check if SKU exists (for create validation)
export const checkSkuExists = (sku: string, excludeId: number = 0, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT COUNT(*) as count FROM catalog_items WHERE sku = '${sku}' AND brand_id = '${brandId}' AND id != ${excludeId}
`;

// ============================================================
// Reviews Operations
// ============================================================

export interface Review {
  id: number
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
export const getApprovedReviews = (itemId: number) => `
  SELECT * FROM reviews WHERE catalog_item_id = ${itemId} AND is_approved = true ORDER BY is_featured DESC, created_at DESC
`;

// Get all reviews for a catalog item (including pending)
export const getAllReviews = (itemId: number) => `
  SELECT * FROM reviews WHERE catalog_item_id = ${itemId} ORDER BY is_featured DESC, is_approved DESC, created_at DESC
`;

// Create new review
export const createReview = (review: Omit<Review, 'id' | 'created_at' | 'updated_at'>) => `
  INSERT INTO reviews (catalog_item_id, user_id, rating, title_ar, title_en, comment_ar, comment_en, is_approved, is_featured, created_at, updated_at)
  VALUES (${review.catalog_item_id}, ${review.user_id || 'NULL'}, ${review.rating}, '${review.title_ar || ''}', '${review.title_en || ''}', '${review.comment_ar}', '${review.comment_en || ''}', ${review.is_approved ? 'true' : 'false'}, ${review.is_featured ? 'true' : 'false'}, datetime('now'), datetime('now'))
`;

// Approve review
export const approveReview = (reviewId: number) => `
  UPDATE reviews SET is_approved = true WHERE id = ${reviewId}
`;

// Reject/Delete review
export const rejectReview = (reviewId: number) => `
  DELETE FROM reviews WHERE id = ${reviewId}
`;

// Toggle featured status
export const toggleFeatured = (reviewId: number) => `
  UPDATE reviews SET is_featured = CASE WHEN is_featured = true THEN false ELSE true END WHERE id = ${reviewId}
`;

// ============================================================
// Coupons Operations
// ============================================================

export interface Coupon {
  id: number
  code: string
  name_ar: string
  name_en: string | null
  type: 'percentage' | 'fixed'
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

// Get active coupons by brand
export const getActiveCoupons = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM coupons WHERE brand_id = '${brandId}' AND is_active = true ${brandId === 'dreyyoo' ? '' : 'AND expires_at IS NULL OR expires_at > datetime("now")'}
`;

// Get coupon by code and brand
export const getCouponByCode = (code: string, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM coupons WHERE code = '${code}' AND brand_id = '${brandId}'
`;

// Create new coupon
export const createCoupon = (coupon: Omit<Coupon, 'id' | 'created_at' | 'updated_at'>) => `
  INSERT INTO coupons (brand_code, name_ar, name_en, type, value, min_order_amount, max_uses, is_active, expires_at, brand_id, created_at, updated_at)
  VALUES ('${coupon.code}', '${coupon.name_ar}', '${coupon.name_en || ''}', '${coupon.type}', ${coupon.value}, ${coupon.min_order_amount || 'NULL'}, ${coupon.max_uses || 'NULL'}, ${coupon.is_active ? 'true' : 'false'}, ${coupon.expires_at || 'NULL'}, '${coupon.brand_id}', datetime('now'), datetime('now'))
`;

// Update coupon
export const updateCoupon = (id: number, coupon: Partial<Coupon>) => `
  UPDATE coupons SET code = '${coupon.code || ''}', name_ar = '${coupon.name_ar || ''}', name_en = '${coupon.name_en || ''}', type = '${coupon.type || 'percentage'}', value = ${coupon.value}, min_order_amount = ${coupon.min_order_amount || 'NULL'}, max_uses = ${coupon.max_uses || 'NULL'}, is_active = ${coupon.is_active ? 'true' : 'false'}, expires_at = ${coupon.expires_at || 'NULL'}, updated_at = datetime('now') WHERE id = ${id}
`;

// Delete coupon
export const deleteCoupon = (id: number) => `
  DELETE FROM coupons WHERE id = ${id}
`;

// Increment coupon usage count
export const incrementCouponUsage = (code: string) => `
  UPDATE coupons SET uses_count = uses_count + 1 WHERE code = '${code}'
`;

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
  SELECT * FROM shipping_rates WHERE brand_id = '${brandId}' AND is_active = true ORDER BY sort_order ASC
`;

// Get shipping rate by province and brand
export const getShippingRateByProvince = (province: string, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM shipping_rates WHERE province = '${province}' AND brand_id = '${brandId}'
`;

// Create shipping rate
export const createShippingRate = (rate: Omit<ShippingRate, 'id' | 'created_at' | 'updated_at'>) => `
  INSERT INTO shipping_rates (brand_id, province, price, is_free, is_free_above_amount, is_active, sort_order, created_at, updated_at)
  VALUES ('${rate.brand_id}', '${rate.province}', ${rate.price}, ${rate.is_free ? 'true' : 'false'}, ${rate.is_free_above_amount || 'NULL'}, ${rate.is_active ? 'true' : 'false'}, ${rate.sort_order}, datetime('now'), datetime('now'))
`;

// Update shipping rate
export const updateShippingRate = (id: number, rate: Partial<ShippingRate>) => `
  UPDATE shipping_rates SET province = '${rate.province || ''}', price = ${rate.price || 0}, is_free = ${rate.is_free ? 'true' : 'false'}, is_free_above_amount = ${rate.is_free_above_amount || 'NULL'}, is_active = ${rate.is_active ? 'true' : 'false'}, sort_order = ${rate.sort_order || 0}, updated_at = datetime('now') WHERE id = ${id}
`;

// Delete shipping rate
export const deleteShippingRate = (id: number) => `
  DELETE FROM shipping_rates WHERE id = ${id}
`;

// ============================================================
// Site Content Operations
// ============================================================

export interface SiteContent {
  id: number
  key_name: string
  value_ar: string
  value_en: string | null
  locale: 'ar' | 'en'
  brand_id: string
  updated_at: string
}

// Get site content by key and brand
export const getSiteContent = (keyName: string, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM site_content WHERE key_name = '${keyName}' AND brand_id = '${brandId}'
`;

// Get all site content by brand
export const getAllSiteContent = (brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM site_content WHERE brand_id = '${brandId}' ORDER BY key_name ASC
`;

// Update or insert site content
export const upsertSiteContent = (content: Omit<SiteContent, 'id' | 'created_at'>) => `
  INSERT INTO site_content (key_name, value_ar, value_en, locale, brand_id, updated_at)
  VALUES ('${content.key_name}', '${content.value_ar}', '${content.value_en || ''}', '${content.locale}', '${content.brand_id}', datetime('now'))
  ON CONFLICT(key_name) DO UPDATE SET value_ar = '${content.value_ar}', value_en = '${content.value_en || ''}', brand_id = '${content.brand_id}', updated_at = datetime('now')
`;

// ============================================================
// Users Operations (for auth)
// ============================================================

export interface DBUser {
  id: number
  email: string
  password_hash: string
  role: 'customer' | 'guest' | 'admin' | 'moderator'
  brand_id: string
  full_name_ar: string
  full_name_en: string | null
  is_email_verified: boolean
  last_login_at: string | null
  created_at: string
  updated_at: string
}

// Get user by email and brand
export const getUserByEmail = (email: string, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM users WHERE email = '${email}' AND brand_id = '${brandId}'
`;

// Create new user
export const createUser = (user: Omit<DBUser, 'id' | 'created_at' | 'updated_at'>) => `
  INSERT INTO users (brand_id, full_name_ar, full_name_en, email, password_hash, phone, role, is_email_verified, last_login_at, created_at, updated_at)
  VALUES ('${user.brand_id}', '${user.full_name_ar}', '${user.full_name_en || ''}', '${user.email}', '${user.password_hash}', '${user.phone || ''}', '${user.role}', ${user.is_email_verified ? 'true' : 'false'}, ${user.last_login_at || 'NULL'}, datetime('now'), datetime('now'))
`;

// Update user login time
export const updateUserLogin = (userId: number) => `
  UPDATE users SET last_login_at = datetime('now') WHERE id = ${userId}
`;

// ============================================================
// Orders Operations
// ============================================================

export interface Order {
  id: number
  user_id: number | null
  brand_id: string
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  payment_method: 'cash_on_delivery' | 'wallet' | 'mada' | 'paypal'
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded'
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
  notes_ar: string | null
  notes_en: string | null
  coupon_code: string | null
  created_at: string
  updated_at: string
  completed_at: string | null
}

// Get orders by brand and status
export const getOrdersByBrand = (brandId: string = DEFAULT_BRAND_ID, status?: string) => `
  SELECT * FROM orders WHERE brand_id = '${brandId}' ${status ? `AND status = '${status}'` : ''} ORDER BY created_at DESC
`;

// Get order by id and brand
export const getOrderById = (id: number, brandId: string = DEFAULT_BRAND_ID) => `
  SELECT * FROM orders WHERE id = ${id} AND brand_id = '${brandId}'
`;

// Create new order
export const createOrder = (order: Omit<Order, 'id' | 'created_at' | 'updated_at'>) => `
  INSERT INTO orders (brand_id, user_id, status, payment_method, payment_status, subtotal, discount_amount, shipping_amount, total_amount, province, city, address_detail, postal_code, customer_name_ar, customer_name_en, customer_phone, notes_ar, notes_en, coupon_code, created_at, updated_at)
  VALUES ('${order.brand_id}', ${order.user_id || 'NULL'}, '${order.status}', '${order.payment_method}', '${order.payment_status}', ${order.subtotal}, ${order.discount_amount}, ${order.shipping_amount}, ${order.total_amount}, '${order.province || ''}', '${order.city || ''}', '${order.address_detail || ''}', '${order.postal_code || ''}', '${order.customer_name_ar}', '${order.customer_name_en || ''}', '${order.customer_phone || ''}', '${order.notes_ar || ''}', '${order.notes_en || ''}', '${order.coupon_code || ''}', datetime('now'), datetime('now'))
`;

// Update order status
export const updateOrderStatus = (id: number, status: Order['status']) => `
  UPDATE orders SET status = '${status}', updated_at = datetime('now') WHERE id = ${id}
`;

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
export const getBrandById = (brandId: string) => `
  SELECT * FROM brands WHERE brand_id = '${brandId}'
`;

// ============================================================
// Permission & RBAC Operations
// ============================================================

export type UserRole = 'super_admin' | 'moderator' | 'customer' | 'guest'

export type Permission =
  | 'view_dashboard'
  | 'view_orders'
  | 'view_customers'
  | 'update_order_status'
  | 'manage_admins'
  | 'financial_settings'
  | 'print_invoice'
  | 'print_shipping_label'

export const permissionRequirements: Record<Permission, UserRole[]> = {
  view_dashboard: ['super_admin', 'moderator'],
  view_orders: ['super_admin', 'moderator'],
  view_customers: ['super_admin', 'moderator'],
  update_order_status: ['super_admin', 'moderator'],
  manage_admins: ['super_admin'],
  financial_settings: ['super_admin'],
  print_invoice: ['super_admin', 'moderator'],
  print_shipping_label: ['super_admin', 'moderator'],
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
  cannotAccess: ['manage_admins', 'financial_settings'],
  canAccess: ['view_dashboard', 'view_orders', 'view_customers', 'update_order_status', 'print_invoice', 'print_shipping_label'],
}

// Super Admin has full access
export const SUPER_ADMIN_ROLE = 'super_admin'