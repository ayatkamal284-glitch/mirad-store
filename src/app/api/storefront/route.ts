/**
 * GET /api/storefront?brand=mirad|dreyyoo
 * حزمة بيانات المتجر العامة من Neon: الكتالوج، التقييمات المنشورة،
 * البانرات، نصوص الصفحات، إعدادات المتجر/الدفع/الشحن، الكوبونات، وأسعار
 * المحافظات. كل براند له حزمة وكاش منفصلان في Upstash Redis، ويُبطل كاشه
 * عند أي تعديل إداري، مع الرجوع المباشر إلى Neon عند غياب Redis.
 */
import { getStoreContentDefaults, type StoreContentSettings } from "@/lib/store/settings"
import { DEFAULT_PAYMENT_SETTINGS, type PaymentSettings } from "@/lib/checkout/payment-config"
import { DEFAULT_SHIPPING_SETTINGS, type ShippingSettings } from "@/lib/shipping/egypt"
import type { BannerMap } from "@/lib/store/banners"
import type { PageContentMap } from "@/lib/store/page-content"
import { miradItems } from "@/lib/catalog/mirad"
import { dreyyooItems } from "@/lib/catalog/dreyyoo"
import type { CatalogOverride } from "@/lib/catalog/store"
import { apiError } from "@/lib/api/server"
import { dbQuery, isDatabaseConfigured } from "@/lib/db/runtime"
import {
  STOREFRONT_CACHE_TTL_SECONDS,
  cacheGet,
  cacheSet,
  storefrontCacheKey,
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

type StoreBrand = "mirad" | "dreyyoo"

function resolveBrand(value: string | null): StoreBrand {
  return value === "dreyyoo" ? "dreyyoo" : "mirad"
}

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return Response.json(
      { configured: false, error: "قاعدة البيانات غير مربوطة على هذا النشر بعد." },
      { status: 503 },
    )
  }

  const brand = resolveBrand(new URL(request.url).searchParams.get("brand"))

  // كاش سريع (Redis) منفصل لكل براند — عند غيابه نكمل مباشرة إلى Neon.
  const cached = await cacheGet<Record<string, unknown>>(storefrontCacheKey(brand))
  if (cached) {
    return Response.json(cached, { headers: { "X-Mirad-Cache": "HIT", "X-Mirad-Brand": brand } })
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
         WHERE brand_id = $1
         ORDER BY sort_order ASC, id ASC`,
        [brand],
      ),
      dbQuery<ReviewRow>(
        `SELECT r.*, c.name_ar AS item_name, u.full_name_ar AS user_name
         FROM reviews r
         LEFT JOIN catalog_items c ON c.id = r.catalog_item_id
         LEFT JOIN users u ON u.id = r.user_id
         WHERE r.brand_id = $1
           AND (r.status = 'approved' OR (r.status = 'pending' AND r.is_approved = 1))
         ORDER BY r.created_at DESC`,
        [brand],
      ),
      dbQuery<BannerRow>(
        `SELECT * FROM banners WHERE brand_id = $1
         ORDER BY slot ASC, sort_order ASC, id ASC`,
        [brand],
      ),
      dbQuery<{ page_key: string; field_key: string; value_ar: string }>(
        `SELECT page_key, field_key, value_ar FROM page_content WHERE brand_id = $1`,
        [brand],
      ),
      dbQuery<{ key_name: string; value_json: unknown }>(
        `SELECT key_name, value_json FROM store_settings WHERE brand_id = $1`,
        [brand],
      ),
      dbQuery<CouponRow>(`SELECT * FROM coupons WHERE brand_id = $1 ORDER BY id ASC`, [brand]),
      dbQuery<ShippingRateRow>(
        `SELECT province, price, is_free, is_free_above_amount
         FROM shipping_rates WHERE brand_id = $1 AND is_active = 1
         ORDER BY sort_order ASC, id ASC`,
        [brand],
      ),
    ])

    // الكتالوج الأساسي الثابت لكل براند على حدة.
    const baseCatalog = brand === "mirad" ? miradItems : dreyyooItems
    const deletedBase = new Set<number>()
    const overrides: Record<string, CatalogOverride> = {}
    const custom = []

    for (const row of catalogRows) {
      const item = rowToCatalogItem(row)
      const base =
        baseCatalog.find((entry) => entry.id === item.id) ??
        baseCatalog.find((entry) => entry.name === item.name) ??
        baseCatalog.find((entry) =>
          entry.variants.some((variant) => variant.sku === item.variants[0]?.sku),
        ) ??
        null

      // الحذف الناعم الصريح فقط هو ما يخفي الصنف الأساسي.
      // غياب الصف من قاعدة البيانات لا يعني الحذف (مهم لبراند لم يُبذر بعد).
      if (row.is_deleted) {
        if (base) deletedBase.add(base.id)
        continue
      }

      if (base) {
        const { id: _id, slug: _slug, type: _type, ...editable } = item
        const dreyyooSections = new Set(["herbal-blends", "single-herbs", "care-snacks", "package", "online-programs"])
        if (brand === "dreyyoo" && !dreyyooSections.has(editable.section)) {
          editable.section = base.section
        }
        overrides[String(base.id)] = editable
      } else {
        custom.push(item)
      }
    }
    const deleted = [...deletedBase]

    const pageContent: PageContentMap = {}
    for (const row of pageRows) {
      pageContent[row.page_key] = pageContent[row.page_key] ?? {}
      pageContent[row.page_key][row.field_key] = row.value_ar
    }

    const settingsRow = settingsRows.find((row) => row.key_name === "store_content")
    const settings: StoreContentSettings = {
      ...getStoreContentDefaults(brand),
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

    const layoutRow = settingsRows.find((row) => row.key_name === "layout_theme")
    const layoutTheme =
      typeof layoutRow?.value_json === "string" ? layoutRow.value_json : "theme1"

    const payload = {
      configured: true,
      brand,
      layoutTheme,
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

    await cacheSet(storefrontCacheKey(brand), payload, STOREFRONT_CACHE_TTL_SECONDS)
    return Response.json(payload, { headers: { "X-Mirad-Cache": "MISS", "X-Mirad-Brand": brand } })
  } catch (error) {
    return apiError(error)
  }
}
