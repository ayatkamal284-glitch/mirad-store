"use client"

/**
 * مزامنة لوحة التحكم مع Neon بعد تسجيل الدخول:
 * تدمج الطلبات والعميلات القادمة من الخادم مع النسخة المحلية، وتحدّث
 * التقييمات عند توفرها. تفشل بهدوء في الوضع المحلي.
 */

import { useEffect } from "react"
import { getJson } from "@/lib/api/client"
import { getCurrentUser, SESSION_STORAGE_KEY } from "@/lib/auth/auth"
import {
  CUSTOMERS_STORAGE_KEY,
  CUSTOMERS_UPDATED_EVENT,
  ORDERS_STORAGE_KEY,
  ORDERS_UPDATED_EVENT,
  type CustomerProfile,
  type OrderRecord,
} from "@/lib/checkout/orders"
import { REVIEWS_STORAGE_KEY, REVIEWS_UPDATED_EVENT } from "@/lib/reviews/store"

type BootstrapPayload = {
  orders?: OrderRecord[]
  customers?: CustomerProfile[]
  reviews?: unknown[]
}

function readArray<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

export function AdminDataSync() {
  useEffect(() => {
    if (!getCurrentUser()) return
    let cancelled = false

    const run = async () => {
      const result = await getJson<BootstrapPayload>("/api/admin/bootstrap")
      if (cancelled) return
      if (result.status === 401) {
        // جلسة الخادم منتهية أو أُلغيت → لا نثق بذاكرة الواجهة.
        try {
          window.localStorage.removeItem(SESSION_STORAGE_KEY)
        } catch {
          // تجاهل
        }
        window.location.replace("/admin/login/")
        return
      }
      if (!result.ok || !result.data) return
      const payload = result.data

      if (Array.isArray(payload.orders)) {
        const merged = [...payload.orders]
        for (const order of readArray<OrderRecord>(ORDERS_STORAGE_KEY)) {
          if (!merged.some((entry) => entry.order_number === order.order_number)) {
            merged.push(order)
          }
        }
        try {
          window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(merged))
          window.dispatchEvent(new Event(ORDERS_UPDATED_EVENT))
        } catch {
          // تجاهل
        }
      }

      if (Array.isArray(payload.customers)) {
        const merged = [...payload.customers]
        for (const customer of readArray<CustomerProfile>(CUSTOMERS_STORAGE_KEY)) {
          if (!merged.some((entry) => entry.phone === customer.phone)) {
            merged.push(customer)
          }
        }
        try {
          window.localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(merged))
          window.dispatchEvent(new Event(CUSTOMERS_UPDATED_EVENT))
        } catch {
          // تجاهل
        }
      }

      if (Array.isArray(payload.reviews) && payload.reviews.length > 0) {
        try {
          window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(payload.reviews))
          window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT))
        } catch {
          // تجاهل
        }
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [])

  return null
}
