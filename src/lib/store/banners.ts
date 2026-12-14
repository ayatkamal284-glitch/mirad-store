/**
 * نظام موحّد لبانرات الأقسام: من 1 إلى 10 صور لكل بانر،
 * تقليب تلقائي اختياري بمدة بالثواني، لكل قسم في المتجر.
 *
 * تُحفظ الإعدادات في localStorage (تصدير ثابت) وتقرأها
 * مكوّنات العرض في الصفحات. الصور عبر رابط حتى يمكن ربط R2 لاحقاً.
 */

import { useEffect, useState } from "react"
import { putJson } from "@/lib/api/client"
import { BRAND_UPDATED_EVENT, brandScopedKey, getActiveBrand } from "@/lib/brand/brand"

export const BANNERS_STORAGE_KEY = "mirad_section_banners"
export const BANNERS_UPDATED_EVENT = "mirad:banners-updated"

export const MAX_BANNER_SLIDES = 10
export const MIN_BANNER_SECONDS = 1
export const MAX_BANNER_SECONDS = 30
export const DEFAULT_BANNER_SECONDS = 5

export type BannerSlot =
  | "home"
  | "products"
  | "packages"
  | "about"
  | "contact"
  | "policies"

export const BANNER_SLOTS: Array<{ id: BannerSlot; label: string; route: string }> = [
  { id: "home", label: "الرئيسية", route: "/" },
  { id: "products", label: "المنتجات", route: "/products/" },
  { id: "packages", label: "الباكدجات", route: "/packages/" },
  { id: "about", label: "حكاية البراند", route: "/about/" },
  { id: "contact", label: "تواصل معنا", route: "/contact/" },
  { id: "policies", label: "السياسات", route: "/policies/" },
]

export type BannerSlide = {
  id: string
  image_url: string
  title: string
  subtitle: string
  link_url: string
  alt: string
  /** بنر معطّل يبقى محفوظاً في الإدارة لكنه لا يظهر في المتجر. */
  isActive: boolean
}

export type BannerConfig = {
  slides: BannerSlide[]
  durationSeconds: number
  autoPlay: boolean
}

export type BannerMap = Record<BannerSlot, BannerConfig>

const EMPTY_CONFIG: BannerConfig = {
  slides: [],
  durationSeconds: DEFAULT_BANNER_SECONDS,
  autoPlay: true,
}

function isBrowser(): boolean {
  return typeof window !== "undefined"
}

function emptyMap(): BannerMap {
  return BANNER_SLOTS.reduce((acc, slot) => {
    acc[slot.id] = { ...EMPTY_CONFIG, slides: [] }
    return acc
  }, {} as BannerMap)
}

function sanitizeSlide(raw: unknown): BannerSlide | null {
  if (!raw || typeof raw !== "object") return null
  const entry = raw as Record<string, unknown>
  if (typeof entry.image_url !== "string" || !entry.image_url.trim()) return null
  const activeRaw = entry.isActive ?? entry.is_active
  return {
    id:
      typeof entry.id === "string" && entry.id
        ? entry.id
        : `slide-${Math.random().toString(36).slice(2)}`,
    image_url: entry.image_url.trim(),
    title: typeof entry.title === "string" ? entry.title : "",
    subtitle: typeof entry.subtitle === "string" ? entry.subtitle : "",
    link_url: typeof entry.link_url === "string" ? entry.link_url : "",
    alt: typeof entry.alt === "string" && entry.alt.trim() ? entry.alt : "بانر مِيرَاد",
    isActive: activeRaw !== false && activeRaw !== 0 && activeRaw !== "0",
  }
}

function sanitizeConfig(raw: unknown): BannerConfig {
  if (!raw || typeof raw !== "object") return { ...EMPTY_CONFIG, slides: [] }
  const entry = raw as Record<string, unknown>
  const slides = Array.isArray(entry.slides)
    ? entry.slides
        .map(sanitizeSlide)
        .filter((slide): slide is BannerSlide => slide !== null)
        .slice(0, MAX_BANNER_SLIDES)
    : []
  const duration = Number(entry.durationSeconds)
  return {
    slides,
    durationSeconds:
      Number.isFinite(duration) && duration >= MIN_BANNER_SECONDS && duration <= MAX_BANNER_SECONDS
        ? duration
        : DEFAULT_BANNER_SECONDS,
    autoPlay: entry.autoPlay !== false,
  }
}

export function readBanners(): BannerMap {
  const base = emptyMap()
  if (!isBrowser()) return base
  try {
    const raw = window.localStorage.getItem(brandScopedKey(BANNERS_STORAGE_KEY))
    if (!raw) return base
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object") return base
    for (const slot of BANNER_SLOTS) {
      base[slot.id] = sanitizeConfig((parsed as Record<string, unknown>)[slot.id])
    }
    return base
  } catch {
    return base
  }
}

function writeBanners(map: BannerMap): void {
  if (!isBrowser()) return
  try {
    window.localStorage.setItem(brandScopedKey(BANNERS_STORAGE_KEY), JSON.stringify(map))
    window.dispatchEvent(new Event(BANNERS_UPDATED_EVENT))
  } catch {
    // تجاهل
  }
}

export function getBannerConfig(slot: BannerSlot): BannerConfig {
  return readBanners()[slot]
}

/** كتابة محلية فورية (بدون خادم) مع إطلاق حدث التحديث. */
export function writeBannerConfig(slot: BannerSlot, config: BannerConfig): BannerConfig {
  const clean = sanitizeConfig(config)
  const map = readBanners()
  map[slot] = clean
  writeBanners(map)
  return clean
}

/**
 * حفظ البانر فعلياً في Neon عبر /api/admin/banners (ويُبطل الكاش هناك)،
 * مع كتابة محلية فورية وإرجاع نتيجة واضحة للواجهة.
 */
export async function persistBannerConfig(
  slot: BannerSlot,
  config: BannerConfig,
): Promise<{ ok: boolean; error: string | null; config: BannerConfig }> {
  const clean = writeBannerConfig(slot, config)
  if (clean.slides.length > MAX_BANNER_SLIDES) {
    return {
      ok: false,
      error: `الحد الأقصى ${MAX_BANNER_SLIDES} صور للبانر الواحد.`,
      config: clean,
    }
  }
  const result = await putJson<{ ok?: boolean; error?: string }>("/api/admin/banners", {
    slot,
    config: clean,
    brand: getActiveBrand(),
  })
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.data?.error ??
        (result.status === 401
          ? "انتهت جلسة الدخول. أعيدي تسجيل الدخول ثم حاولي مجدداً."
          : "تعذّر حفظ البانر في قاعدة البيانات. تحقّقي من الاتصال وحاولي مجدداً."),
      config: clean,
    }
  }
  return { ok: true, error: null, config: clean }
}

/** حالة البانر التفاعلية في مكوّنات العميل. */
export function useBannerConfig(slot: BannerSlot): BannerConfig {
  const [config, setConfig] = useState<BannerConfig>(EMPTY_CONFIG)

  useEffect(() => {
    const sync = () => setConfig(getBannerConfig(slot))
    sync()
    window.addEventListener(BANNERS_UPDATED_EVENT, sync)
    window.addEventListener(BRAND_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(BANNERS_UPDATED_EVENT, sync)
      window.removeEventListener(BRAND_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [slot])

  return config
}

export function slotLabel(slot: BannerSlot): string {
  return BANNER_SLOTS.find((entry) => entry.id === slot)?.label ?? slot
}
