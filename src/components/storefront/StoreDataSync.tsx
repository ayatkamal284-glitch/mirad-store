"use client"

/**
 * مزامنة واجهة المتجر مع Neon عند الإقلاع.
 *
 * تجلب /api/storefront وتكتب النتائج في مفاتيح localStorage نفسها التي
 * تقرأها مكوّنات المراحل 1–6، ثم تطلق أحداث التحديث. إن لم تكن قاعدة
 * البيانات مربوطة (503) لا يحدث شيء ويبقى الوضع المحلي/الثابت كما هو.
 */

import { useEffect } from "react"
import { getJson } from "@/lib/api/client"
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

    const run = async () => {
      const result = await getJson<StorefrontPayload>("/api/storefront")
      if (cancelled || !result.ok || !result.data?.configured) return
      const payload = result.data

      if (payload.catalog) {
        try {
          window.localStorage.setItem(
            CATALOG_OVERRIDES_KEY,
            JSON.stringify(payload.catalog.overrides ?? {}),
          )
          window.localStorage.setItem(
            CATALOG_CUSTOM_KEY,
            JSON.stringify(payload.catalog.custom ?? []),
          )
          window.localStorage.setItem(
            CATALOG_DELETED_KEY,
            JSON.stringify(payload.catalog.deleted ?? []),
          )
          window.dispatchEvent(new Event(CATALOG_UPDATED_EVENT))
        } catch {
          // تجاهل
        }
      }

      if (payload.pageContent) write(PAGE_CONTENT_KEY, payload.pageContent, PAGE_CONTENT_UPDATED_EVENT)
      if (payload.banners) write(BANNERS_STORAGE_KEY, payload.banners, BANNERS_UPDATED_EVENT)
      if (payload.settings) write(STORE_CONTENT_KEY, payload.settings, STORE_CONTENT_UPDATED_EVENT)
      if (payload.paymentSettings) {
        write(PAYMENT_SETTINGS_KEY, payload.paymentSettings, PAYMENT_SETTINGS_UPDATED_EVENT)
      }
      if (payload.shippingSettings) {
        write(SHIPPING_SETTINGS_KEY, payload.shippingSettings, SHIPPING_SETTINGS_UPDATED_EVENT)
      }
      if (Array.isArray(payload.reviews)) {
        write(REVIEWS_STORAGE_KEY, payload.reviews, REVIEWS_UPDATED_EVENT)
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
        write(CUSTOM_COUPONS_KEY, custom, COUPONS_UPDATED_EVENT)
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [])

  return null
}
