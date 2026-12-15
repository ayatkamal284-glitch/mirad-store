"use client"

/**
 * مزامنة واجهة المتجر مع Neon عند الإقلاع وعند تبديل البراند.
 *
 * تجلب /api/storefront?brand=<البراند النشط> وتكتب النتائج في مفاتيح
 * localStorage الخاصة بذلك البراند (مِيرَاد يحتفظ بالمفاتيح القديمة)، ثم
 * تطلق أحداث التحديث. إن لم تكن قاعدة البيانات مربوطة (503) لا يحدث شيء
 * ويبقى الوضع المحلي/الثابت كما هو.
 */

import { useEffect } from "react"
import { getJson } from "@/lib/api/client"
import {
  BRAND_UPDATED_EVENT,
  brandScopedKey,
  readActiveBrand,
} from "@/lib/brand/brand"
import { LAYOUT_THEME_EVENT, LAYOUT_THEME_KEY } from "@/lib/theme/layout-theme"
import {
  CATALOG_CUSTOM_KEY,
  CATALOG_DELETED_KEY,
  CATALOG_OVERRIDES_KEY,
  CATALOG_UPDATED_EVENT,
} from "@/lib/catalog/store"
import { PAGE_CONTENT_KEY, PAGE_CONTENT_UPDATED_EVENT } from "@/lib/store/page-content"
import { BANNERS_STORAGE_KEY, BANNERS_UPDATED_EVENT } from "@/lib/store/banners"
import { STORE_CONTENT_KEY, STORE_CONTENT_UPDATED_EVENT } from "@/lib/store/settings"
import { REVIEWS_STORAGE_KEY, REVIEWS_UPDATED_EVENT } from "@/lib/reviews/store"
import { COUPONS_UPDATED_EVENT, CUSTOM_COUPONS_KEY, DEFAULT_COUPONS } from "@/lib/coupons/coupons"
import {
  PAYMENT_SETTINGS_KEY,
  PAYMENT_SETTINGS_UPDATED_EVENT,
} from "@/lib/checkout/payment-config"
import {
  SHIPPING_SETTINGS_KEY,
  SHIPPING_SETTINGS_UPDATED_EVENT,
} from "@/lib/shipping/egypt"

type StorefrontPayload = {
  configured?: boolean
  brand?: string
  layoutTheme?: string
  catalog?: { overrides?: unknown; custom?: unknown[]; deleted?: number[] }
  reviews?: unknown[]
  banners?: unknown
  pageContent?: unknown
  settings?: unknown
  paymentSettings?: unknown
  shippingSettings?: unknown
  coupons?: Array<{
    code: string
    value: number
    type: string
    isActive: boolean
    minOrderAmount: number | null
    maxUses: number | null
    expiresAt: string | null
  }>
}

function write(key: string, value: unknown, event: string): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new Event(event))
  } catch {
    // تجاهل تعذّر التخزين
  }
}

export function StoreDataSync() {
  useEffect(() => {
    let cancelled = false
    let runId = 0

    const run = async () => {
      const current = ++runId
      const brand = readActiveBrand() ?? "mirad"
      const key = (base: string) => brandScopedKey(base, brand)
      const result = await getJson<StorefrontPayload>(`/api/storefront?brand=${brand}`)
      if (cancelled || current !== runId) return
      if (!result.ok || !result.data?.configured) return
      if (result.data.brand && result.data.brand !== brand) return
      const payload = result.data

      if (payload.catalog) {
        try {
          window.localStorage.setItem(
            key(CATALOG_OVERRIDES_KEY),
            JSON.stringify(payload.catalog.overrides ?? {}),
          )
          window.localStorage.setItem(
            key(CATALOG_CUSTOM_KEY),
            JSON.stringify(payload.catalog.custom ?? []),
          )
          window.localStorage.setItem(
            key(CATALOG_DELETED_KEY),
            JSON.stringify(payload.catalog.deleted ?? []),
          )
          window.dispatchEvent(new Event(CATALOG_UPDATED_EVENT))
        } catch {
          // تجاهل
        }
      }

      if (payload.pageContent) {
        write(key(PAGE_CONTENT_KEY), payload.pageContent, PAGE_CONTENT_UPDATED_EVENT)
      }
      if (payload.banners) {
        write(key(BANNERS_STORAGE_KEY), payload.banners, BANNERS_UPDATED_EVENT)
      }
      if (payload.settings) {
        write(key(STORE_CONTENT_KEY), payload.settings, STORE_CONTENT_UPDATED_EVENT)
      }
      if (typeof payload.layoutTheme === "string") {
        try {
          window.localStorage.setItem(key(LAYOUT_THEME_KEY), payload.layoutTheme)
          window.dispatchEvent(new Event(LAYOUT_THEME_EVENT))
        } catch {
          // تجاهل
        }
      }
      if (payload.paymentSettings) {
        write(key(PAYMENT_SETTINGS_KEY), payload.paymentSettings, PAYMENT_SETTINGS_UPDATED_EVENT)
      }
      if (payload.shippingSettings) {
        write(key(SHIPPING_SETTINGS_KEY), payload.shippingSettings, SHIPPING_SETTINGS_UPDATED_EVENT)
      }
      if (Array.isArray(payload.reviews)) {
        write(key(REVIEWS_STORAGE_KEY), payload.reviews, REVIEWS_UPDATED_EVENT)
      }

      if (Array.isArray(payload.coupons)) {
        const defaults = new Map(DEFAULT_COUPONS.map((coupon) => [coupon.code, coupon]))
        const custom = payload.coupons.filter((coupon) => {
          const fallback = defaults.get(coupon.code)
          if (!fallback) return true
          return (
            fallback.value !== coupon.value ||
            fallback.type !== coupon.type ||
            fallback.isActive !== coupon.isActive ||
            fallback.minOrderAmount !== coupon.minOrderAmount ||
            fallback.maxUses !== coupon.maxUses ||
            fallback.expiresAt !== coupon.expiresAt
          )
        })
        write(key(CUSTOM_COUPONS_KEY), custom, COUPONS_UPDATED_EVENT)
      }
    }

    const handleBrandChange = () => {
      void run()
    }

    void run()
    window.addEventListener(BRAND_UPDATED_EVENT, handleBrandChange)
    return () => {
      cancelled = true
      window.removeEventListener(BRAND_UPDATED_EVENT, handleBrandChange)
    }
  }, [])

  return null
}
