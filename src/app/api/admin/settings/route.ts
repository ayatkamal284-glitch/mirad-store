/**
 * /api/admin/settings
 * حفظ إعدادات المتجر في store_settings (JSONB): نصوص المتجر، الدفع، والشحن.
 * Super Admin فقط (الإعدادات المالية/الجذرية).
 */
import { authorize } from "@/lib/auth/server"
import { apiError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery } from "@/lib/db/neon"
import { DEFAULT_STORE_CONTENT, type StoreContentSettings } from "@/lib/store/settings"
import { DEFAULT_PAYMENT_SETTINGS, type PaymentSettings } from "@/lib/checkout/payment-config"
import { DEFAULT_SHIPPING_SETTINGS, type ShippingSettings } from "@/lib/shipping/egypt"
import { invalidateStorefrontCache } from "@/lib/cache/redis"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = {
  patch?: Partial<StoreContentSettings>
  settings?: Partial<StoreContentSettings>
  payment?: Partial<PaymentSettings>
  shipping?: Partial<ShippingSettings>
}

const CONTENT_KEY = "store_content"
const PAYMENT_KEY = "payment_settings"
const SHIPPING_KEY = "shipping_settings"

async function readStored<T>(key: string, fallback: T): Promise<T> {
  const rows = await dbQuery<{ value_json: unknown }>(
    `SELECT value_json FROM store_settings WHERE brand_id = 'mirad' AND key_name = $1`,
    [key],
  )
  const value = rows[0]?.value_json
  return value && typeof value === "object" ? { ...fallback, ...(value as T) } : fallback
}

async function saveStored(key: string, value: unknown): Promise<void> {
  await dbMutate(
    `INSERT INTO store_settings (brand_id, key_name, value_json)
     VALUES ('mirad', $1, $2::jsonb)
     ON CONFLICT (brand_id, key_name)
     DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = now()`,
    [key, JSON.stringify(value)],
  )
}

export async function GET(request: Request) {
  const { response } = await authorize("financial_settings", request)
  if (response) return response
  try {
    return Response.json({
      settings: await readStored(CONTENT_KEY, DEFAULT_STORE_CONTENT),
      payment: await readStored(PAYMENT_KEY, DEFAULT_PAYMENT_SETTINGS),
      shipping: await readStored(SHIPPING_KEY, DEFAULT_SHIPPING_SETTINGS),
    })
  } catch (error) {
    return apiError(error)
  }
}

export async function PUT(request: Request) {
  const { response } = await authorize("financial_settings", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  if (!body || typeof body !== "object") {
    return Response.json({ error: "لا توجد إعدادات للحفظ." }, { status: 400 })
  }

  try {
    const contentPatch = body.settings ?? body.patch
    if (contentPatch && typeof contentPatch === "object") {
      const merged = {
        ...(await readStored(CONTENT_KEY, DEFAULT_STORE_CONTENT)),
        ...contentPatch,
      }
      await saveStored(CONTENT_KEY, merged)
    }
    if (body.payment && typeof body.payment === "object") {
      const merged = {
        ...(await readStored(PAYMENT_KEY, DEFAULT_PAYMENT_SETTINGS)),
        ...body.payment,
      }
      await saveStored(PAYMENT_KEY, merged)
    }
    if (body.shipping && typeof body.shipping === "object") {
      const merged = {
        ...(await readStored(SHIPPING_KEY, DEFAULT_SHIPPING_SETTINGS)),
        ...body.shipping,
      }
      await saveStored(SHIPPING_KEY, merged)
    }

    await invalidateStorefrontCache()
    return Response.json({
      ok: true,
      settings: await readStored(CONTENT_KEY, DEFAULT_STORE_CONTENT),
      payment: await readStored(PAYMENT_KEY, DEFAULT_PAYMENT_SETTINGS),
      shipping: await readStored(SHIPPING_KEY, DEFAULT_SHIPPING_SETTINGS),
    })
  } catch (error) {
    return apiError(error)
  }
}
