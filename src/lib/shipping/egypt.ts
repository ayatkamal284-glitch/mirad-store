/**
 * شحن مصر — المصدر الوحيد لأسعار المحافظات الـ27.
 * الأسعار معتمدة بالجنيه المصري (ج) وتُستخدم في السلة وإتمام الطلب.
 */

import { putJson } from "@/lib/api/client"
import { brandScopedKey, getActiveBrand } from "@/lib/brand/brand"

export const EGYPT_PROVINCES = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "القليوبية",
  "الدقهلية",
  "الشرقية",
  "الغربية",
  "المنوفية",
  "البحيرة",
  "كفر الشيخ",
  "دمياط",
  "بورسعيد",
  "الإسماعيلية",
  "السويس",
  "الفيوم",
  "بني سويف",
  "المنيا",
  "أسيوط",
  "سوهاج",
  "قنا",
  "الأقصر",
  "أسوان",
  "البحر الأحمر",
  "مطروح",
  "شمال سيناء",
  "جنوب سيناء",
  "الوادي الجديد",
] as const

export type EgyptProvince = (typeof EGYPT_PROVINCES)[number]

/**
 * أسعار الشحن المعتمدة لكل محافظة (بالجنيه المصري).
 * تُطابق بيانات db/seed-mirad.sql وdb/schema.sql.
 */
export const EGYPT_SHIPPING_RATES: Record<EgyptProvince, number> = {
  // 112 ج
  القاهرة: 112,
  الجيزة: 112,
  // 117 ج
  الإسكندرية: 117,
  // 125 ج
  القليوبية: 125,
  الدقهلية: 125,
  الشرقية: 125,
  الغربية: 125,
  المنوفية: 125,
  البحيرة: 125,
  "كفر الشيخ": 125,
  دمياط: 125,
  بورسعيد: 125,
  الإسماعيلية: 125,
  السويس: 125,
  // 155 ج
  الفيوم: 155,
  "بني سويف": 155,
  المنيا: 155,
  أسيوط: 155,
  سوهاج: 155,
  قنا: 155,
  الأقصر: 155,
  أسوان: 155,
  "البحر الأحمر": 155,
  مطروح: 155,
  // 300 ج
  "شمال سيناء": 300,
  "جنوب سيناء": 300,
  "الوادي الجديد": 300,
}

export const SHIPPING_SETTINGS_KEY = "mirad_settings"
export const SHIPPING_SETTINGS_UPDATED_EVENT = "mirad:shipping-settings-updated"

export type ShippingSettings = {
  /** حد الشحن المجاني بالجنيه، أو null لتعطيله. */
  freeShippingThreshold: number | null
  /** أسعار مخصّصة لكل محافظة تُغلّب على الأسعار الافتراضية عند الحفظ. */
  provinceRates: Record<string, number>
}

export const DEFAULT_SHIPPING_SETTINGS: ShippingSettings = {
  freeShippingThreshold: null,
  provinceRates: {},
}

/** يقرأ إعدادات الشحن من التخزين المحلي (تضبطها لوحة التحكم). */
export function readShippingSettings(): ShippingSettings {
  if (typeof window === "undefined") return DEFAULT_SHIPPING_SETTINGS
  try {
    const raw = window.localStorage.getItem(brandScopedKey(SHIPPING_SETTINGS_KEY))
    if (!raw) return DEFAULT_SHIPPING_SETTINGS
    const parsed = JSON.parse(raw) as Partial<ShippingSettings> & Record<string, unknown>
    const threshold =
      typeof parsed.freeShippingThreshold === "number" && parsed.freeShippingThreshold > 0
        ? parsed.freeShippingThreshold
        : null
    const rates: Record<string, number> = {}
    if (parsed.provinceRates && typeof parsed.provinceRates === "object") {
      for (const [province, price] of Object.entries(
        parsed.provinceRates as Record<string, unknown>,
      )) {
        if (typeof price === "number" && Number.isFinite(price) && price >= 0) {
          rates[province] = price
        }
      }
    }
    return { freeShippingThreshold: threshold, provinceRates: rates }
  } catch {
    return DEFAULT_SHIPPING_SETTINGS
  }
}

/** يحفظ إعدادات الشحن كاملة، يزامنها مع الخادم، ويُعلم الواجهات المفتوحة. */
export async function saveShippingSettings(settings: ShippingSettings): Promise<{
  ok: boolean
  error: string | null
  settings: ShippingSettings
}> {
  const next: ShippingSettings = {
    freeShippingThreshold:
      typeof settings.freeShippingThreshold === "number" && settings.freeShippingThreshold > 0
        ? settings.freeShippingThreshold
        : null,
    provinceRates: { ...settings.provinceRates },
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(brandScopedKey(SHIPPING_SETTINGS_KEY), JSON.stringify(next))
      window.dispatchEvent(new Event(SHIPPING_SETTINGS_UPDATED_EVENT))
    } catch {
      // تجاهل
    }
  }
  const result = await putJson<{ ok?: boolean; error?: string }>("/api/admin/settings", {
    shipping: next,
    brand: getActiveBrand(),
  })
  return {
    ok: result.ok,
    error: result.ok
      ? null
      : result.data?.error ?? "تعذّر حفظ إعدادات الشحن في قاعدة البيانات.",
    settings: next,
  }
}

/** السعر الفعلي للمحافظة: المخصّص من الإعدادات ثم الافتراضي المعتمد. */
export function getProvinceRate(province: string | null | undefined): number | null {
  if (!province) return null
  if (!(province in EGYPT_SHIPPING_RATES)) return null
  const override = readShippingSettings().provinceRates[province]
  if (typeof override === "number" && Number.isFinite(override)) return override
  return EGYPT_SHIPPING_RATES[province as EgyptProvince]
}

/** كل المحافظات مع أسعارها الفعلية (للعرض في لوحة التحكم والواجهة). */
export function getEffectiveProvinceRates(): Record<EgyptProvince, number> {
  const overrides = readShippingSettings().provinceRates
  const result = {} as Record<EgyptProvince, number>
  for (const province of EGYPT_PROVINCES) {
    const override = overrides[province]
    result[province] =
      typeof override === "number" && Number.isFinite(override)
        ? override
        : EGYPT_SHIPPING_RATES[province]
  }
  return result
}

export type ShippingCalculation = {
  /** المبلغ المستحق للشحن بالجنيه. */
  amount: number
  /** هل الشحن مجاني (بسبب باكدج أو حد الشحن)؟ */
  isFree: boolean
  /** سبب الإعفاء إن وُجد. */
  freeReason: "package" | "threshold" | null
  /** هل المحافظة غير محددة بعد؟ */
  pending: boolean
  /** سعر المحافظة قبل الإعفاء (null إذا لم تُحدد). */
  baseRate: number | null
}

/**
 * يحسب الشحن وفق المحافظة والمجموع الفرعي ونوع العناصر.
 * الأولوية: باكدج بشحن مجاني ← حد الشحن المجاني ← سعر المحافظة.
 */
export function calculateShipping(input: {
  province: string | null | undefined
  subtotal: number
  hasFreeShippingItem: boolean
  settings?: ShippingSettings
}): ShippingCalculation {
  const settings = input.settings ?? DEFAULT_SHIPPING_SETTINGS

  if (input.hasFreeShippingItem) {
    return {
      amount: 0,
      isFree: true,
      freeReason: "package",
      pending: false,
      baseRate: null,
    }
  }

  const threshold = settings.freeShippingThreshold
  if (threshold !== null && input.subtotal >= threshold) {
    return {
      amount: 0,
      isFree: true,
      freeReason: "threshold",
      pending: false,
      baseRate: null,
    }
  }

  const baseRate = getProvinceRate(input.province)
  if (baseRate === null) {
    return {
      amount: 0,
      isFree: false,
      freeReason: null,
      pending: true,
      baseRate: null,
    }
  }

  return {
    amount: baseRate,
    isFree: false,
    freeReason: null,
    pending: false,
    baseRate,
  }
}

/** تنسيق المبلغ بالجنيه المصري. */
export function formatEGP(value: number): string {
  return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 }).format(value)} ج`
}
