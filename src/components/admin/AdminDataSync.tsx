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
import { BRAND_UPDATED_EVENT, readActiveBrand } from "@/lib/brand/brand"

const POLL_INTERVAL_MS = 60_000

export function AdminDataSync() {
  useEffect(() => {
    if (!hasAdminSession()) return

    // مزامنة البراندين معاً: البراند النشط يظهر فوراً، والآخر يغذي العرض المدموج
    // وتنبيه «طلبات براند آخر» دون الحاجة لتحديث يدوي (كل براند بمفتاح معدل مستقل).
    const refreshBoth = (force = false) => {
      const active = readActiveBrand() ?? "mirad"
      const other = active === "mirad" ? "dreyyoo" : "mirad"
      void refreshAdminData(force ? { force: true } : {})
      void refreshAdminData(force ? { force: true, brand: other } : { brand: other })
    }

    refreshBoth(true)

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") refreshBoth()
    }
    const forceRefresh = () => refreshBoth(true)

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
