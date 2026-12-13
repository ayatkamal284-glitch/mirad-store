/**
 * إرسال نماذج المتجر في الوضع الثابت:
 * - نحفظ نسخة محلية دائماً حتى يعمل النموذج على Vercel Static.
 * - نحاول الإرسال إلى API الخلفي (D1) إن كان متاحاً، وإلا نبقيه محفوظاً محلياً.
 */

import { postJson } from "@/lib/api/client"
import { addPendingReview } from "@/lib/reviews/store"

const STOCK_KEY = "mirad_stock_notifications"
const PENDING_REVIEWS_KEY = "mirad_pending_reviews"

export type StockNotificationPayload = {
  itemId: number
  itemName: string
  variantSku: string
  variantLabel: string
  name: string
  email: string
  phone: string
}

export type PendingReviewPayload = {
  itemId: number
  itemName: string
  name: string
  rating: 1 | 2 | 3 | 4 | 5
  comment: string
}

function readList<T>(key: string): T[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

function appendToList<T>(key: string, value: T): void {
  if (typeof window === "undefined") return
  try {
    const list = readList<T>(key)
    list.unshift(value)
    window.localStorage.setItem(key, JSON.stringify(list.slice(0, 200)))
  } catch {
    // التخزين المحلي قد يكون معطلاً في وضع التصفح الخاص — نتجاهل بهدوء
  }
}

export async function submitStockNotification(
  payload: StockNotificationPayload,
): Promise<{ saved: true; synced: boolean }> {
  appendToList(STOCK_KEY, {
    ...payload,
    brand_id: "mirad",
    created_at: new Date().toISOString(),
  })

  const synced = await postJson("/api/stock-notifications", {
    ...payload,
    brand_id: "mirad",
  })

  return { saved: true, synced }
}

export async function submitPendingReview(
  payload: PendingReviewPayload,
): Promise<{ saved: true; synced: boolean }> {
  // يُحفظ في المخزن الموحّد ليظهر فوراً في لوحة المراجعة
  addPendingReview(payload)

  const synced = await postJson("/api/reviews", {
    ...payload,
    brand_id: "mirad",
  })

  return { saved: true, synced }
}

export function readStockNotifications<T = StockNotificationPayload>(): T[] {
  return readList<T>(STOCK_KEY)
}

export function readPendingReviews<T = PendingReviewPayload>(): T[] {
  return readList<T>(PENDING_REVIEWS_KEY)
}
