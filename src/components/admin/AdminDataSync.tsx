"use client"

/**
 * مزامنة لوحة التحكم مع Neon بعد تسجيل الدخول:
 * - تحديث فوري عند الإقلاع.
 * - تحديث تلقائي خفيف كل دقيقة طالما التبويب ظاهر فقط.
 * - تحديث فوري عند العودة إلى التبويب أو طلبه يدوياً من زر «تحديث الطلبات».
 *
 * تفشل بهدوء في الوضع المحلي دون قاعدة بيانات.
 */

import { useEffect } from "react"
import {
  ADMIN_DATA_REFRESH_EVENT,
  hasAdminSession,
  refreshAdminData,
} from "@/lib/admin/admin-sync"
import { BRAND_UPDATED_EVENT } from "@/lib/brand/brand"

const POLL_INTERVAL_MS = 60_000

export function AdminDataSync() {
  useEffect(() => {
    if (!hasAdminSession()) return

    void refreshAdminData({ force: true })

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refreshAdminData()
    }
    const forceRefresh = () => void refreshAdminData({ force: true })

    const timer = window.setInterval(refreshIfVisible, POLL_INTERVAL_MS)
    window.addEventListener("focus", refreshIfVisible)
    document.addEventListener("visibilitychange", refreshIfVisible)
    window.addEventListener(ADMIN_DATA_REFRESH_EVENT, forceRefresh)
    window.addEventListener(BRAND_UPDATED_EVENT, forceRefresh)

    return () => {
      window.clearInterval(timer)
      window.removeEventListener("focus", refreshIfVisible)
      document.removeEventListener("visibilitychange", refreshIfVisible)
      window.removeEventListener(ADMIN_DATA_REFRESH_EVENT, forceRefresh)
      window.removeEventListener(BRAND_UPDATED_EVENT, forceRefresh)
    }
  }, [])

  return null
}
