/**
 * Database types — mirrors db/schema.sql
 * Every table carries brand_id ('mirad' | 'dreyyoo') for isolation.
 */

// Brands
export type Brand = {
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

// Users
export type User = {
  id: number
  full_name_ar: string
  full_name_en: string | null
  email: string
  /** تجزئة PBKDF2-SHA256 فقط — تُعيَّن عند أول دخول، ولا تُخزَّن كلمة مرور نصية. */
  password_hash: string | null
  password_salt: string | null
  password_iterations: number | null
  password_set_at: string | null
  phone: string | null
  role: "customer" | "guest" | "admin" | "moderator" | "super_admin"
  is_email_verified: boolean
  last_login_at: string | null
  brand_id: string
  created_at: string
  updated_at: string
}

// Catalog Items
export type CatalogItem = {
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

// Banners
export type Banner = {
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

// Site Content
export type SiteContent = {
  id: number
  key_name: string
  value_ar: string
  value_en: string | null
  locale: "ar" | "en"
  brand_id: string
  updated_at: string
}

// Shipping Rates
export type ShippingRate = {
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

// Coupons
export type Coupon = {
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

// Orders
export type Order = {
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

// Order Items — بنود الطلب مع المتغيّر المختار والسعر وقت الطلب
export type OrderItem = {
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

// Review
export type Review = {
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

// Stock notifications ("أعلمني عند التوفر")
export type StockNotification = {
  id: number
  brand_id: string
  user_id: number | null
  catalog_item_id: number
  email: string
  is_notified: boolean
  created_at: string
}

// Query filters
export type BrandFilter = "mirad" | "dreyyoo"

// Export brand-specific types
export const BrandFilters = {
  MIRAD: "mirad" as BrandFilter,
  DREYYOO: "dreyyoo" as BrandFilter,
} as const
