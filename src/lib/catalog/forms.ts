/**
 * إرسال نماذج المتجر:
 * - حفظ إشعارات التوفر محلياً ثم مزامنتها مع API الخلفي.
 * - إرسال التقييمات مباشرة إلى /api/reviews مع إرجاع حالة الخطأ الفعلية.
 */

import { postJsonResult } from "@/lib/api/client"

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

export type SubmitReviewResult = {
  saved: boolean
  synced: boolean
  status?: number
  error?: string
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
): Promise<{ saved: boolean; synced: boolean }> {
  appendToList(STOCK_KEY, {
    ...payload,
    brand_id: "mirad",
    created_at: new Date().toISOString(),
  })

  const res = await postJsonResult<{ ok?: boolean }>("/api/stock-notifications", {
    ...payload,
    brand_id: "mirad",
  })

  return { saved: res.ok, synced: res.ok }
}

export async function submitPendingReview(
  payload: PendingReviewPayload,
): Promise<SubmitReviewResult> {
  const res = await postJsonResult<{ ok?: boolean; error?: string }>("/api/reviews", {
    action: "submit",
    review: payload,
  })
  if (!res.ok) {
    return {
      saved: false,
      synced: false,
      status: res.status,
      error: res.data?.error ?? "تعذّر إرسال التقييم إلى الخادم.",
    }
  }
  return { saved: true, synced: true, status: res.status }
}

export function readStockNotifications<T = StockNotificationPayload>(): T[] {
  return readList<T>(STOCK_KEY)
}

export function readPendingReviews<T = PendingReviewPayload>(): T[] {
  return readList<T>(PENDING_REVIEWS_KEY)
}
