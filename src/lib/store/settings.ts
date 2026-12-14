/**
 * إعدادات محتوى المتجر القابلة للتعديل من لوحة التحكم:
 * الشريط الإعلاني العلوي، بيانات التواصل، ونصوص السياسات.
 *
 * تُحفظ في localStorage (التصدير الثابت لا يملك خادماً)، مع قيم افتراضية
 * مطابقة لبيانات مِيرَاد الرسمية. كل الصفحات التي تعرض هذه البيانات تقرأها
 * من هنا حتى ينعكس التعديل فوراً في المتجر.
 */

import {
  FACEBOOK_URL,
  INSTAGRAM_URL,
  WHATSAPP_URL,
} from "@/lib/catalog/contact"
import { putJson } from "@/lib/api/client"
import { BRAND_UPDATED_EVENT, brandScopedKey, getActiveBrand, type BrandId } from "@/lib/brand/brand"

export const STORE_CONTENT_KEY = "mirad_store_content"
export const STORE_CONTENT_UPDATED_EVENT = "mirad:store-content-updated"

export type StoreContentSettings = {
  /** نص الشريط الإعلاني أعلى المتجر. */
  announcementText: string
  /** رقم واتساب كما يُعرض (يمكن أن يحتوي مسافات ورموزاً). */
  whatsappNumber: string
  instagramUrl: string
  facebookUrl: string
  /** نص مخصّص لسياسة الشحن (فارغ = الافتراضي). */
  policyShipping: string
  /** نص مخصّص لسياسة الاستبدال والإرجاع. */
  policyReturn: string
  /** نص مخصّص للأسئلة الشائعة. */
  policyFaq: string
}

export const DEFAULT_STORE_CONTENT: StoreContentSettings = {
  announcementText: "شحن مجاني لباكدجي الفخامة والملكة • عناية طبيعية 100% من قلب الطبيعة",
  whatsappNumber: "01107125799",
  instagramUrl: INSTAGRAM_URL,
  facebookUrl: FACEBOOK_URL,
  policyShipping: "",
  policyReturn: "",
  policyFaq: "",
}

/** القيم الافتراضية الفعلية للبراند (بدون أي كتابة في التخزين). */
export function getStoreContentDefaults(brand: BrandId = getActiveBrand()): StoreContentSettings {
  if (brand === "dreyyoo") {
    return {
      ...DEFAULT_STORE_CONTENT,
      announcementText: "مشروبات عشبية وعناية صحية • توصيل لكل محافظات مصر",
      whatsappNumber: "01107125868",
      instagramUrl: "https://www.instagram.com/dr_eyyoo_eg/",
      facebookUrl: "",
    }
  }
  return DEFAULT_STORE_CONTENT
}

function clean(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback
}

export function readStoreContent(): StoreContentSettings {
  const defaults = getStoreContentDefaults()
  if (typeof window === "undefined") return defaults
  try {
    const raw = window.localStorage.getItem(brandScopedKey(STORE_CONTENT_KEY))
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<StoreContentSettings>
    return {
      announcementText: clean(parsed.announcementText, defaults.announcementText),
      whatsappNumber: clean(parsed.whatsappNumber, defaults.whatsappNumber),
      instagramUrl: clean(parsed.instagramUrl, defaults.instagramUrl),
      facebookUrl: clean(parsed.facebookUrl, defaults.facebookUrl),
      policyShipping:
        typeof parsed.policyShipping === "string" ? parsed.policyShipping : "",
      policyReturn: typeof parsed.policyReturn === "string" ? parsed.policyReturn : "",
      policyFaq: typeof parsed.policyFaq === "string" ? parsed.policyFaq : "",
    }
  } catch {
    return defaults
  }
}

export type ContentSaveResult = {
  ok: boolean
  error: string | null
  settings: StoreContentSettings
}

/**
 * حفظ إعدادات المحتوى فعلياً في Neon عبر /api/admin/settings (مع إبطال الكاش)،
 * مع كتابة محلية فورية وإرجاع نتيجة واضحة للواجهة.
 */
export async function saveStoreContent(
  patch: Partial<StoreContentSettings>,
): Promise<ContentSaveResult> {
  const next = { ...readStoreContent(), ...patch }
  const brand = getActiveBrand()
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(brandScopedKey(STORE_CONTENT_KEY), JSON.stringify(next))
      window.dispatchEvent(new Event(STORE_CONTENT_UPDATED_EVENT))
    } catch {
      // تجاهل تعذّر التخزين
    }
  }
  const result = await putJson<{ ok?: boolean; error?: string }>("/api/admin/settings", {
    patch,
    brand,
  })
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.data?.error ??
        (result.status === 401
          ? "انتهت جلسة الدخول. أعيدي تسجيل الدخول ثم حاولي مجدداً."
          : "تعذّر حفظ الإعدادات في قاعدة البيانات. تحقّقي من الاتصال وحاولي مجدداً."),
      settings: next,
    }
  }
  return { ok: true, error: null, settings: next }
}

/** استعادة نص افتراضي واحد مع مزامنة الخادم. */
export function resetStoreContentSection(
  field: keyof StoreContentSettings,
): Promise<ContentSaveResult> {
  return saveStoreContent({ [field]: getStoreContentDefaults()[field] })
}

export { BRAND_UPDATED_EVENT }

/** رقم واتساب دولي للاستخدام في روابط wa.me (مصر 20). */
export function toWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "")
  if (!digits) return "201107125799"
  if (digits.startsWith("20")) return digits
  if (digits.startsWith("0")) return `20${digits.slice(1)}`
  if (digits.length === 10) return `20${digits}`
  return digits
}

export function whatsAppUrlFrom(raw: string): string {
  return `https://wa.me/${toWhatsAppDigits(raw)}`
}

/** رقم الهاتف بصيغة عرض مقروءة. */
export function formatPhoneDisplay(raw: string): string {
  const digits = toWhatsAppDigits(raw)
  if (digits.startsWith("20") && digits.length >= 12) {
    const rest = digits.slice(2)
    return `+20 ${rest.slice(0, 2)} ${rest.slice(2)}`
  }
  return raw
}

export { WHATSAPP_URL }
