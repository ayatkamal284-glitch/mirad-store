/**
 * تحويل صفوف Neon Postgres إلى الأشكال التي تستخدمها الواجهة، والعكس.
 * يحافظ على عقد المراحل 1–6 (MiradItem / StoreReview / BannerConfig ...).
 */
import type { MiradItem, MiradSection, MiradVariant, ItemAvailability } from "@/lib/catalog/mirad"
import type { StoreReview, ReviewStatus } from "@/lib/reviews/store"
import type { BannerConfig, BannerSlide } from "@/lib/store/banners"
import type { CouponRule } from "@/lib/coupons/coupons"
import type { CustomerProfile, OrderLine, OrderRecord, OrderStatus, PaymentStatus } from "@/lib/checkout/orders"

const LOGO = "/images/mirad/logo-mirad.jpg"
const DREYYOO_LOGO = "/images/dreyyoo/logo-dreyyoo.jpeg"

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    const parsed = JSON.parse(raw)
    return (parsed ?? fallback) as T
  } catch {
    return fallback
  }
}

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : []

const asString = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback

const flag = (value: unknown): boolean => value === true || value === 1 || value === "1"

const SECTIONS: MiradSection[] = [
  "hair",
  "skin",
  "body",
  "package",
  "herbal-blends",
  "single-herbs",
  "care-snacks",
  "online-programs",
]

// ============================================================
// Catalog
// ============================================================

export type CatalogRow = {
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
  is_available: number | boolean
  is_featured: number | boolean
  image_url: string | null
  package_items_json: string | null
  metadata_json: string | null
  sort_order: number
  is_deleted?: number | boolean
  created_at: string
  updated_at: string
}

export function rowToCatalogItem(row: CatalogRow): MiradItem {
  const meta = parseJson<Record<string, unknown>>(row.metadata_json, {})
  if (meta._full && typeof meta._full === "object") {
    return { ...(meta._full as MiradItem), id: row.id }
  }

  const variants: MiradVariant[] =
    Array.isArray(meta.variants) && meta.variants.length > 0
      ? (meta.variants as MiradVariant[])
      : [
          {
            id: `db-${row.id}`,
            label: "العبوة الأساسية",
            price: Number(row.price) || 0,
            compare_at_price: row.compare_at_price === null ? null : Number(row.compare_at_price),
            stock_quantity: Number(row.stock_quantity) || 0,
            sku: row.sku ?? `MIRAD-${row.id}`,
          },
        ]

  const metaAvailability = meta.availability
  const availability: ItemAvailability =
    metaAvailability === "hidden" || metaAvailability === "out_of_stock"
      ? metaAvailability
      : flag(row.is_available)
        ? "available"
        : Number(row.stock_quantity) > 0
          ? "available"
          : "out_of_stock"

  const section = SECTIONS.includes(meta.section as MiradSection)
    ? (meta.section as MiradSection)
    : row.type === "package"
      ? "package"
      : "hair"

  const packageContents =
    Array.isArray(meta.package_contents) && meta.package_contents.length > 0
      ? asStringArray(meta.package_contents)
      : parseJson<unknown>(row.package_items_json, [])

  return {
    id: row.id,
    slug: asString(meta.slug, row.sku ? row.sku.toLowerCase() : `item-${row.id}`),
    name: row.name_ar,
    type: row.type,
    section,
    tagline: asString(meta.tagline),
    description: row.description_ar ?? "",
    suitable_for: asString(meta.suitable_for),
    ingredients: asStringArray(meta.ingredients),
    benefits: asStringArray(meta.benefits),
    features: asStringArray(meta.features),
    usage: asStringArray(meta.usage),
    variants,
    image_url: row.image_url ?? (row.brand_id === "dreyyoo" ? DREYYOO_LOGO : LOGO),
    availability,
    is_featured: flag(row.is_featured),
    free_shipping: flag(meta.free_shipping),
    package_contents: Array.isArray(packageContents) ? packageContents : [],
    usage_card: asStringArray(meta.usage_card),
    follow_up_card: asStringArray(meta.follow_up_card),
    discount_card: typeof meta.discount_card === "string" ? meta.discount_card : null,
    gift: typeof meta.gift === "string" ? meta.gift : null,
  }
}

/** بيانات INSERT/UPDATE لصنف واحد (بدون id). */
export function catalogItemToParams(item: MiradItem): unknown[] {
  const minPrice = item.variants.length
    ? Math.min(...item.variants.map((variant) => Number(variant.price) || 0))
    : 0
  const compare = item.variants.find((variant) => variant.compare_at_price)?.compare_at_price ?? null
  const stock = item.variants.reduce((total, variant) => total + (Number(variant.stock_quantity) || 0), 0)
  const metadata = {
    section: item.section,
    availability: item.availability,
    tagline: item.tagline,
    suitable_for: item.suitable_for,
    ingredients: item.ingredients,
    benefits: item.benefits,
    features: item.features,
    usage: item.usage,
    usage_card: item.usage_card,
    follow_up_card: item.follow_up_card,
    discount_card: item.discount_card,
    gift: item.gift,
    free_shipping: item.free_shipping,
    package_contents: item.package_contents,
    variants: item.variants,
    slug: item.slug,
    _full: item,
  }
  return [
    item.name,
    null,
    item.description,
    null,
    item.type,
    null,
    minPrice,
    compare,
    item.variants[0]?.sku ?? `MIRAD-${item.id}`,
    stock,
    item.availability === "hidden" ? 0 : item.availability === "available" ? 1 : 0,
    item.is_featured ? 1 : 0,
    item.image_urls?.[0] ?? item.image_url,
    JSON.stringify(item.package_contents),
    JSON.stringify(metadata),
    0,
  ]
}

// ============================================================
// Reviews
// ============================================================

export type ReviewRow = {
  id: number
  brand_id: string
  catalog_item_id: number
  user_id: number | null
  author_name: string | null
  rating: number
  title_ar: string | null
  comment_ar: string
  is_approved: number | boolean
  is_featured: number | boolean
  status: string
  source: string
  created_at: string
  item_name?: string | null
  user_name?: string | null
}

export function rowToStoreReview(row: ReviewRow): StoreReview {
  const status: ReviewStatus =
    row.status === "approved" || row.status === "rejected" ? row.status : row.status === "pending" ? "pending" : flag(row.is_approved) ? "approved" : "pending"
  const rating = Math.max(1, Math.min(5, Math.round(Number(row.rating) || 5))) as 1 | 2 | 3 | 4 | 5
  return {
    id: `db-${row.id}`,
    itemId: row.catalog_item_id,
    itemName: row.item_name ?? "",
    name: row.author_name || row.user_name || "عميلة مِيرَاد",
    rating,
    comment: row.comment_ar,
    date: String(row.created_at).slice(0, 10),
    status,
    isFeatured: flag(row.is_featured) && status === "approved",
    source: row.source === "seed" ? "seed" : "submission",
  }
}

export function reviewNumericId(id: string): number | null {
  const match = id.match(/^db-(\d+)$/)
  return match ? Number(match[1]) : null
}

// ============================================================
// Banners
// ============================================================

export type BannerRow = {
  id: number
  title_ar: string
  description_ar: string | null
  subtitle_ar: string | null
  image_url: string
  link_url: string | null
  is_active: number | boolean
  sort_order: number
  carousel_duration: number
  slot: string
  alt_ar: string | null
  auto_play: number | boolean
}

export function rowsToBannerConfig(rows: BannerRow[]): BannerConfig {
  const ordered = [...rows].sort((a, b) => a.sort_order - b.sort_order)
  const slides: BannerSlide[] = ordered.map((row) => ({
    id: `db-${row.id}`,
    image_url: row.image_url,
    title: row.title_ar ?? "",
    subtitle: row.description_ar ?? row.subtitle_ar ?? "",
    link_url: row.link_url ?? "",
    alt: row.alt_ar ?? "بانر مِيرَاد",
    isActive: flag(row.is_active),
  }))
  const first = ordered[0]
  return {
    slides,
    durationSeconds: first ? Math.max(1, Math.min(30, Math.round((Number(first.carousel_duration) || 5000) / 1000))) : 5,
    autoPlay: first ? flag(first.auto_play) : true,
  }
}

// ============================================================
// Coupons
// ============================================================

export type CouponRow = {
  id: number
  code: string
  name_ar: string
  type: "percentage" | "fixed"
  value: number
  min_order_amount: number | null
  max_uses: number | null
  uses_count: number
  is_active: number | boolean
  expires_at: string | null
  brand_id: string
}

export function rowToCoupon(row: CouponRow): CouponRule {
  return {
    code: row.code.toUpperCase(),
    nameAr: row.name_ar,
    type: row.type === "fixed" ? "fixed" : "percentage",
    value: Number(row.value) || 0,
    minOrderAmount: row.min_order_amount === null ? null : Number(row.min_order_amount),
    maxUses: row.max_uses === null ? null : Number(row.max_uses),
    isActive: flag(row.is_active),
    expiresAt: row.expires_at,
    brand_id: "mirad",
  }
}

// ============================================================
// Orders & customers
// ============================================================

export type OrderRow = {
  id: number
  order_number: string | null
  brand_id: string
  status: string
  payment_method: string
  payment_status: string
  payment_reference: string | null
  receipt_url: string | null
  subtotal: number
  discount_amount: number
  shipping_amount: number
  total_amount: number
  coupon_code: string | null
  province: string | null
  city: string | null
  address_detail: string | null
  customer_name_ar: string
  customer_email: string | null
  customer_phone: string | null
  notes_ar: string | null
  shipping_company?: string | null
  tracking_number?: string | null
  delivery_notes?: string | null
  created_at: string
  updated_at: string
}

export type OrderItemRow = {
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
  free_shipping: number | boolean
  section: string | null
}

const ORDER_STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]

export function rowToOrderRecord(row: OrderRow, items: OrderItemRow[]): OrderRecord {
  const status = ORDER_STATUSES.includes(row.status as OrderStatus) ? (row.status as OrderStatus) : "pending"
  const paymentStatus: PaymentStatus =
    row.payment_status === "paid" || row.payment_status === "failed" || row.payment_status === "refunded"
      ? row.payment_status
      : "pending"
  const lines: OrderLine[] = items.map((item) => ({
    id: item.catalog_item_id ?? 0,
    type: item.item_type,
    brand_id: item.brand_id === "dreyyoo" ? "dreyyoo" : "mirad",
    name: item.name_ar,
    variantId: item.variant_id ?? "",
    variantLabel: item.variant_label ?? "",
    sku: item.sku ?? "",
    section: item.section ? (item.section as MiradSection) : undefined,
    unitPrice: Number(item.unit_price) || 0,
    compareAtPrice: null,
    quantity: Number(item.quantity) || 1,
    freeShipping: flag(item.free_shipping),
    lineTotal: Number(item.line_total) || 0,
  }))
  const orderNumber = row.order_number ?? String(row.id)
  return {
    id: orderNumber,
    order_number: orderNumber,
    brand_id: row.brand_id === "dreyyoo" ? "dreyyoo" : "mirad",
    status,
    payment_method: row.payment_method === "wallet" ? "wallet" : "cash_on_delivery",
    payment_status: paymentStatus,
    payment_reference: row.payment_reference,
    receipt_data_url: row.receipt_url,
    subtotal: Number(row.subtotal) || 0,
    discount_amount: Number(row.discount_amount) || 0,
    shipping_amount: Number(row.shipping_amount) || 0,
    total_amount: Number(row.total_amount) || 0,
    coupon_code: row.coupon_code,
    province: row.province ?? "",
    city: row.city ?? "",
    address_detail: row.address_detail ?? "",
    customer_name_ar: row.customer_name_ar,
    customer_email: row.customer_email ?? "",
    customer_phone: row.customer_phone ?? "",
    notes_ar: row.notes_ar ?? "",
    shipping_company: row.shipping_company ?? "",
    tracking_number: row.tracking_number ?? "",
    delivery_notes: row.delivery_notes ?? "",
    items: lines,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export type CustomerRow = {
  brand_id?: string
  phone: string
  name: string
  email: string | null
  province: string | null
  city: string | null
  address_detail: string | null
  orders_count: number
  total_spent: number
  first_order_at: string | null
  last_order_at: string | null
  order_numbers: string[] | null
}

export function rowToCustomerProfile(row: CustomerRow): CustomerProfile {
  return {
    id: row.phone,
    brand_id: row.brand_id === "dreyyoo" ? "dreyyoo" : "mirad",
    name: row.name,
    phone: row.phone,
    email: row.email ?? "",
    province: row.province ?? "",
    city: row.city ?? "",
    address_detail: row.address_detail ?? "",
    orders_count: Number(row.orders_count) || 0,
    total_spent: Number(row.total_spent) || 0,
    first_order_at: row.first_order_at ?? "",
    last_order_at: row.last_order_at ?? "",
    order_numbers: Array.isArray(row.order_numbers) ? row.order_numbers : [],
  }
}
