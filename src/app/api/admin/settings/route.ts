/**
 * /api/admin/settings?brand=...
 * حفظ إعدادات المتجر في store_settings (JSONB): نصوص المتجر، الدفع، والشحن.
 * كل براند له صفوفه ومفاتيحه المستقلة ويُبطل كاشه وحده.
 * Super Admin فقط (الإعدادات المالية/الجذرية).
 */
import { authorize } from "@/lib/auth/server"
import { apiError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery } from "@/lib/db/runtime"
import { DEFAULT_STORE_CONTENT, getStoreContentDefaults, type StoreContentSettings } from "@/lib/store/settings"
import { DEFAULT_PAYMENT_SETTINGS, type PaymentSettings } from "@/lib/checkout/payment-config"
import { DEFAULT_SHIPPING_SETTINGS, type ShippingSettings } from "@/lib/shipping/egypt"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = {
  patch?: Partial<StoreContentSettings>
  settings?: Partial<StoreContentSettings>
  payment?: Partial<PaymentSettings>
  shipping?: Partial<ShippingSettings>
  brand?: string
}

const CONTENT_KEY = "store_content"
const PAYMENT_KEY = "payment_settings"
const SHIPPING_KEY = "shipping_settings"

type StoreBrand = "mirad" | "dreyyoo"

function resolveBrand(value: string | null | undefined): StoreBrand {
  return value === "dreyyoo" ? "dreyyoo" : "mirad"
}

async function readStored<T>(brand: StoreBrand, key: string, fallback: T): Promise<T> {
  const rows = await dbQuery<{ value_json: unknown }>(
    `SELECT value_json FROM store_settings WHERE brand_id = $1 AND key_name = $2`,
    [brand, key],
  )
  const value = rows[0]?.value_json
  return value && typeof value === "object" ? { ...fallback, ...(value as T) } : fallback
}

async function saveStored(brand: StoreBrand, key: string, value: unknown): Promise<void> {
  await dbMutate(
    `INSERT INTO store_settings (brand_id, key_name, value_json)
     VALUES ($1, $2, $3::jsonb)
     ON CONFLICT (brand_id, key_name)
     DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = now()`,
    [brand, key, JSON.stringify(value)],
  )
}

export async function GET(request: Request) {
  const { response } = await authorize("financial_settings", request)
  if (response) return response
  const brand = resolveBrand(new URL(request.url).searchParams.get("brand"))
  try {
    return Response.json({
      brand,
      settings: await readStored(brand, CONTENT_KEY, getStoreContentDefaults(brand)),
      payment: await readStored(brand, PAYMENT_KEY, DEFAULT_PAYMENT_SETTINGS),
      shipping: await readStored(brand, SHIPPING_KEY, DEFAULT_SHIPPING_SETTINGS),
    })
  } catch (error) {
    return apiError(error)
  }
}

export async function PUT(request: Request) {
  const { admin, response } = await authorize("financial_settings", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  if (!body || typeof body !== "object") {
    return Response.json({ error: "لا توجد إعدادات للحفظ." }, { status: 400 })
  }
  const brand = resolveBrand(body.brand)

  try {
    const contentPatch = body.settings ?? body.patch
    if (contentPatch && typeof contentPatch === "object") {
      const merged = {
        ...(await readStored(brand, CONTENT_KEY, DEFAULT_STORE_CONTENT)),
        ...contentPatch,
      }
      await saveStored(brand, CONTENT_KEY, merged)
    }
    if (body.payment && typeof body.payment === "object") {
      const merged = {
        ...(await readStored(brand, PAYMENT_KEY, DEFAULT_PAYMENT_SETTINGS)),
        ...body.payment,
      }
      await saveStored(brand, PAYMENT_KEY, merged)
    }
    if (body.shipping && typeof body.shipping === "object") {
      const merged = {
        ...(await readStored(brand, SHIPPING_KEY, DEFAULT_SHIPPING_SETTINGS)),
        ...body.shipping,
      }
      await saveStored(brand, SHIPPING_KEY, merged)
    }

    await invalidateStorefrontCache(brand)
    const changed = [
      contentPatch ? "نصوص المتجر" : null,
      body.payment ? "الدفع" : null,
      body.shipping ? "الشحن" : null,
    ].filter(Boolean)
    await logAdminActivity({
      brand,
      actor: admin?.email,
      action: "حفظ إعدادات المتجر",
      target: changed.join("، ") || "بدون تغييرات",
    })
    return Response.json({
      ok: true,
      brand,
      settings: await readStored(brand, CONTENT_KEY, DEFAULT_STORE_CONTENT),
      payment: await readStored(brand, PAYMENT_KEY, DEFAULT_PAYMENT_SETTINGS),
      shipping: await readStored(brand, SHIPPING_KEY, DEFAULT_SHIPPING_SETTINGS),
    })
  } catch (error) {
    return apiError(error)
  }
}
