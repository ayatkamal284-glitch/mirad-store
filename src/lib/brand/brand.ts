/**
 * طبقة اختيار البراند (مِيرَاد / DrEyYoO).
 *
 * - اختيار العميل يُحفظ في localStorage ويُشارَك بين المتجر ولوحة التحكم،
 *   فأي قسم إداري يعرض بيانات البراند النشط تلقائياً.
 * - لا اختيار محفوظ = عرض بوابة اختيار البراند.
 * - تخزين البيانات المحلية مفصول لكل براند عبر brandScopedKey:
 *   مِيرَاد يحتفظ بالمفاتيح القديمة كما هي (بلا فقدان بيانات)،
 *   وDrEyYoO يستخدم مفاتيح منفصلة لاحقة.
 */

import { BRAND_THEMES, type BrandId, type BrandTheme } from "@/lib/theme"

export type { BrandId }

export const ACTIVE_BRAND_KEY = "mirad_active_brand"
export const BRAND_UPDATED_EVENT = "mirad:brand-updated"

export const BRAND_IDS: BrandId[] = ["mirad", "dreyyoo"]

export type BrandInfo = {
  id: BrandId
  nameAr: string
  nameEn: string
  tagline: string
  description: string
  logoUrl: string
  theme: BrandTheme
}

export const BRANDS: Record<BrandId, BrandInfo> = {
  mirad: {
    id: "mirad",
    nameAr: "مِيرَاد",
    nameEn: "Mirad",
    tagline: "جمال من قلب الطبيعة",
    description: "العناية الطبيعية بالشعر والجسم بالأعشاب والمنتجات الطبيعية.",
    logoUrl: "/images/mirad/logo-mirad.jpg",
    theme: BRAND_THEMES.mirad,
  },
  dreyyoo: {
    id: "dreyyoo",
    nameAr: "DrEyYoO",
    nameEn: "DrEyYoO",
    tagline: "المشروبات العشبية والعناية الصحية",
    description: "المشروبات العشبية والعناية الصحية.",
    logoUrl: "/images/dreyyoo/logo-dreyyoo.svg",
    theme: BRAND_THEMES.dreyyoo,
  },
}

export function isBrandId(value: unknown): value is BrandId {
  return value === "mirad" || value === "dreyyoo"
}

/** البراند المختار أو null إن لم تختَر بعد (تُعرض البوابة). */
export function readActiveBrand(): BrandId | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(ACTIVE_BRAND_KEY)
    return isBrandId(raw) ? raw : null
  } catch {
    return null
  }
}

/** البراند الفعلي للعمليات: المختار أو مِيرَاد كافتراضي آمن. */
export function getActiveBrand(): BrandId {
  return readActiveBrand() ?? "mirad"
}

export function saveActiveBrand(brand: BrandId): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(ACTIVE_BRAND_KEY, brand)
    window.dispatchEvent(new Event(BRAND_UPDATED_EVENT))
  } catch {
    // تجاهل تعذّر التخزين
  }
}

/** مسح الاختيار = إعادة عرض بوابة البراندات. */
export function clearActiveBrand(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(ACTIVE_BRAND_KEY)
    window.dispatchEvent(new Event(BRAND_UPDATED_EVENT))
  } catch {
    // تجاهل
  }
}

/**
 * مفتاح تخزين محلي مفصول لكل براند.
 * مِيرَاد يحتفظ بالمفتاح الأصلي لعدم فقدان بيانات المراحل السابقة.
 */
export function brandScopedKey(base: string, brand: BrandId = getActiveBrand()): string {
  return brand === "mirad" ? base : `${base}_${brand}`
}

export function brandLabel(brand: BrandId | null | undefined): string {
  return brand && isBrandId(brand) ? BRANDS[brand].nameAr : BRANDS.mirad.nameAr
}
