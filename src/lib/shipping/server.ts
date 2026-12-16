/**
 * حساب الشحن على الخادم — للتحقق من قيمة العميل عند إنشاء الطلب.
 * يقرأ إعدادات البراند من Neon: store_settings (shipping_settings) + shipping_rates.
 */
import { dbQuery } from "@/lib/db/runtime"
import {
  DEFAULT_SHIPPING_SETTINGS,
  EGYPT_SHIPPING_RATES,
  type EgyptProvince,
  type ShippingSettings,
} from "./egypt"

export type StoreBrand = "mirad" | "dreyyoo"

export async function loadBrandShippingSettings(
  brand: StoreBrand,
): Promise<ShippingSettings> {
  const [settingsRows, rateRows] = await Promise.all([
    dbQuery<{ value_json: unknown }>(
      `SELECT value_json FROM store_settings
       WHERE brand_id = $1 AND key_name = 'shipping_settings'`,
      [brand],
    ),
    dbQuery<{ province: string; price: number }>(
      `SELECT province, price FROM shipping_rates
       WHERE brand_id = $1 AND is_active = 1`,
      [brand],
    ),
  ])

  const stored =
    settingsRows[0]?.value_json && typeof settingsRows[0].value_json === "object"
      ? (settingsRows[0].value_json as Partial<ShippingSettings>)
      : {}
  const provinceRates: Record<string, number> = {}
  for (const row of rateRows) {
    const price = Number(row.price)
    if (Number.isFinite(price)) provinceRates[row.province] = price
  }

  return {
    ...DEFAULT_SHIPPING_SETTINGS,
    ...stored,
    provinceRates: { ...provinceRates, ...(stored.provinceRates ?? {}) },
  }
}

/**
 * الشحن المتوقع للعناصر المادية بنفس أولوية الواجهة:
 * شحن مجاني لعنصر مادي ← حد الشحن المجاني ← سعر المحافظة.
 * يعيد null إذا كانت المحافظة غير معروفة.
 */
export function expectedShippingAmount(input: {
  province: string | null | undefined
  physicalSubtotal: number
  hasFreeShippingItem: boolean
  settings: ShippingSettings
}): number | null {
  if (input.hasFreeShippingItem) return 0

  const threshold = input.settings.freeShippingThreshold
  if (threshold !== null && input.physicalSubtotal >= threshold) return 0

  const province = input.province?.trim()
  if (!province || !(province in EGYPT_SHIPPING_RATES)) return null

  const override = input.settings.provinceRates[province]
  if (typeof override === "number" && Number.isFinite(override)) return override
  return EGYPT_SHIPPING_RATES[province as EgyptProvince]
}
