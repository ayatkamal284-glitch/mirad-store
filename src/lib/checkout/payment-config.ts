/**
 * إعدادات الدفع — تُعدَّل من لوحة التحكم وتنعكس في إتمام الطلب.
 * تشمل تفعيل/تعطيل طرق الدفع وبيانات التحويل للمحافظ الإلكترونية.
 */

import { putJson } from "@/lib/api/client"
import { brandScopedKey, getActiveBrand } from "@/lib/brand/brand"

export const PAYMENT_SETTINGS_KEY = "mirad_payment_settings"
export const PAYMENT_SETTINGS_UPDATED_EVENT = "mirad:payment-settings-updated"

export type PaymentSettings = {
  /** تفعيل الدفع عند الاستلام. */
  codEnabled: boolean
  /** تفعيل الدفع عبر المحافظ الإلكترونية. */
  walletEnabled: boolean
  /** رقم المحفظة الرسمي الذي تحوّل إليه العميلة. */
  walletNumber: string
  /** اسم المستفيد الظاهر للعميلة. */
  walletName: string
  /** قنوات المحافظ المقبولة (نص وصفي). */
  walletChannels: string
}

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  codEnabled: true,
  walletEnabled: true,
  walletNumber: "01107125799",
  walletName: "مِيرَاد",
  walletChannels: "فودافون كاش • إنستاباي • المحافظ البنكية",
}

export function readPaymentSettings(): PaymentSettings {
  if (typeof window === "undefined") return DEFAULT_PAYMENT_SETTINGS
  try {
    const raw = window.localStorage.getItem(brandScopedKey(PAYMENT_SETTINGS_KEY))
    if (!raw) return DEFAULT_PAYMENT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<PaymentSettings>
    return {
      codEnabled: parsed.codEnabled !== false,
      walletEnabled: parsed.walletEnabled !== false,
      walletNumber: parsed.walletNumber?.trim() || DEFAULT_PAYMENT_SETTINGS.walletNumber,
      walletName: parsed.walletName?.trim() || DEFAULT_PAYMENT_SETTINGS.walletName,
      walletChannels: parsed.walletChannels?.trim() || DEFAULT_PAYMENT_SETTINGS.walletChannels,
    }
  } catch {
    return DEFAULT_PAYMENT_SETTINGS
  }
}

export async function savePaymentSettings(
  patch: Partial<PaymentSettings>,
): Promise<{ ok: boolean; error: string | null; settings: PaymentSettings }> {
  const next: PaymentSettings = { ...readPaymentSettings(), ...patch }
  // لا يجوز تعطيل الطريقتين معاً حتى لا تتعطّل عملية الشراء.
  if (!next.codEnabled && !next.walletEnabled) {
    next.codEnabled = true
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(brandScopedKey(PAYMENT_SETTINGS_KEY), JSON.stringify(next))
      window.dispatchEvent(new Event(PAYMENT_SETTINGS_UPDATED_EVENT))
    } catch {
      // تجاهل
    }
  }
  const result = await putJson<{ ok?: boolean; error?: string }>("/api/admin/settings", {
    payment: next,
    brand: getActiveBrand(),
  })
  return {
    ok: result.ok,
    error: result.ok
      ? null
      : result.data?.error ?? "تعذّر حفظ إعدادات الدفع في قاعدة البيانات.",
    settings: next,
  }
}
