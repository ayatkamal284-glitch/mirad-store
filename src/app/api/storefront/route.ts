/**
 * GET /api/storefront
 * حزمة بيانات المتجر العامة من Neon: الكتالوج، التقييمات المنشورة،
 * البانرات، نصوص الصفحات، إعدادات المتجر/الدفع/الشحن، الكوبونات، وأسعار
 * المحافظات. تُخزَّن النتيجة في Upstash Redis لمدة قصيرة وتُبطَل عند أي تعديل
 * إداري، مع الرجوع المباشر إلى Neon عند غياب Redis.
 */
import { DEFAULT_STORE_CONTENT, type StoreContentSettings } from "@/lib/store/settings"
import { DEFAULT_PAYMENT_SETTINGS, type PaymentSettings } from "@/lib/checkout/payment-config"
import { DEFAULT_SHIPPING_SETTINGS, type ShippingSettings } from "@/lib/shipping/egypt"
import type { BannerMap } from "@/lib/store/banners"
import type { PageContentMap } from "@/lib/store/page-content"
import { miradItems } from "@/lib/catalog/mirad"
import type { CatalogOverride } from "@/lib/catalog/store"
import { apiError } from "@/lib/api/server"
import { dbQuery, isDatabaseConfigured } from "@/lib/db/neon"
import {
  CACHE_KEYS,
  STOREFRONT_CACHE_TTL_SECONDS,
  cacheGet,
  cacheSet,
} from "@/lib/cache/redis"
import {
  rowsToBannerConfig,
  rowToCatalogItem,
  rowToCoupon,
  rowToStoreReview,
  type BannerRow,
  type CatalogRow,
  type CouponRow,
  type ReviewRow,
} from "@/lib/db/mappers"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/** مواضع البانرات الستة (نسخة نقية بلا React لتعمل داخل Route Handler). */
const BANNER_SLOT_IDS = ["home", "products", "packages", "about", "contact", "policies"] as const

type ShippingRateRow = {
  province: string
  price: number
  is_free: number | boolean
  is_free_above_amount: number | null
}

export async function GET() {
  if (!isDatabaseConfigured()) {
    return Response.json(
      { configured: false, error: "قاعدة البيانات غير مربوطة على هذا النشر بعد." },
      { status: 503 },
    )
  }

  // كاش سريع (Redis) — عند غيابه نكمل مباشرة إلى Neon.
  const cached = await cacheGet<Record<string, unknown>>(CACHE_KEYS.storefront)
  if (cached) {
    return Response.json(cached, { headers: { "X-Mirad-Cache": "HIT" } })
  }

  try {
    const [
      catalogRows,
      reviewRows,
      bannerRows,
      pageRows,
      settingsRows,
      couponRows,
      shippingRows,
    ] = await Promise.all([
      dbQuery<CatalogRow>(
        `SELECT * FROM catalog_items
         WHERE brand_id = 'mirad' AND COALESCE(is_deleted, 0) = 0
         ORDER BY sort_order ASC, id ASC`,
      ),
      dbQuery<ReviewRow>(
        `SELECT r.*, c.name_ar AS item_name, u.full_name_ar AS user_name
         FROM reviews r
         LEFT JOIN catalog_items c ON c.id = r.catalog_item_id
         LEFT JOIN users u ON u.id = r.user_id
         WHERE r.brand_id = 'mirad'
           AND (r.status = 'approved' OR (r.status = 'pending' AND r.is_approved = 1))
         ORDER BY r.created_at DESC`,
      ),
      dbQuery<BannerRow>(
        `SELECT * FROM banners WHERE brand_id = 'mirad' AND is_active = 1
         ORDER BY slot ASC, sort_order ASC, id ASC`,
      ),
      dbQuery<{ page_key: string; field_key: string; value_ar: string }>(
        `SELECT page_key, field_key, value_ar FROM page_content WHERE brand_id = 'mirad'`,
      ),
      dbQuery<{ key_name: string; value_json: unknown }>(
        `SELECT key_name, value_json FROM store_settings WHERE brand_id = 'mirad'`,
      ),
      dbQuery<CouponRow>(
        `SELECT * FROM coupons WHERE brand_id = 'mirad' ORDER BY id ASC`,
      ),
      dbQuery<ShippingRateRow>(
        `SELECT province, price, is_free, is_free_above_amount
         FROM shipping_rates WHERE brand_id = 'mirad' AND is_active = 1
         ORDER BY sort_order ASC, id ASC`,
      ),
    ])

    const catalogItems = catalogRows.map(rowToCatalogItem)
    const baseIds = new Set(miradItems.map((item) => item.id))
    const matchedBase = new Set<number>()
    const overrides: Record<string, CatalogOverride> = {}
    const custom = []

    for (const item of catalogItems) {
      const base =
        miradItems.find((entry) => entry.id === item.id) ??
        miradItems.find((entry) => entry.name === item.name) ??
        null
      if (base) {
        matchedBase.add(base.id)
        const { id: _id, slug: _slug, type: _type, ...editable } = item
        overrides[String(base.id)] = editable
      } else {
        custom.push(item)
      }
    }
    const deleted = [...baseIds].filter((id) => !matchedBase.has(id))

    const pageContent: PageContentMap = {}
    for (const row of pageRows) {
      pageContent[row.page_key] = pageContent[row.page_key] ?? {}
      pageContent[row.page_key][row.field_key] = row.value_ar
    }

    const settingsRow = settingsRows.find((row) => row.key_name === "store_content")
    const settings: StoreContentSettings = {
      ...DEFAULT_STORE_CONTENT,
      ...(settingsRow && settingsRow.value_json && typeof settingsRow.value_json === "object"
        ? (settingsRow.value_json as Partial<StoreContentSettings>)
        : {}),
    }

    const paymentRow = settingsRows.find((row) => row.key_name === "payment_settings")
    const paymentSettings: PaymentSettings = {
      ...DEFAULT_PAYMENT_SETTINGS,
      ...(paymentRow && paymentRow.value_json && typeof paymentRow.value_json === "object"
        ? (paymentRow.value_json as Partial<PaymentSettings>)
        : {}),
    }

    // أسعار المحافظات من الجدول المرجعي، وأي تخصيص إداري يغلب عليها.
    const shippingRow = settingsRows.find((row) => row.key_name === "shipping_settings")
    const storedShipping =
      shippingRow && shippingRow.value_json && typeof shippingRow.value_json === "object"
        ? (shippingRow.value_json as Partial<ShippingSettings>)
        : {}
    const provinceRates: Record<string, number> = {}
    for (const row of shippingRows) {
      const price = Number(row.price)
      if (Number.isFinite(price)) provinceRates[row.province] = price
    }
    const shippingSettings: ShippingSettings = {
      ...DEFAULT_SHIPPING_SETTINGS,
      ...storedShipping,
      provinceRates: { ...provinceRates, ...(storedShipping.provinceRates ?? {}) },
    }

    const banners = BANNER_SLOT_IDS.reduce((acc, slot) => {
      acc[slot] = rowsToBannerConfig(bannerRows.filter((row) => row.slot === slot))
      return acc
    }, {} as BannerMap)

    const payload = {
      configured: true,
      generatedAt: new Date().toISOString(),
      catalog: { overrides, custom, deleted },
      reviews: reviewRows.map(rowToStoreReview),
      banners,
      pageContent,
      settings,
      paymentSettings,
      shippingSettings,
      coupons: couponRows.map(rowToCoupon),
    }

    await cacheSet(CACHE_KEYS.storefront, payload, STOREFRONT_CACHE_TTL_SECONDS)
    return Response.json(payload, { headers: { "X-Mirad-Cache": "MISS" } })
  } catch (error) {
    return apiError(error)
  }
}
