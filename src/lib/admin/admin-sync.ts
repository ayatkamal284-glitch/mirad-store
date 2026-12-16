/**
 * مزامنة بيانات لوحة التحكم مع Neon.
 *
 * - يسحب الطلبات والعميلات والتقييمات من /api/admin/bootstrap ويكتبها في نفس
 *   مفاتيح localStorage التي تقرأها صفحات اللوحة (مع إطلاق أحداث التحديث).
 * - يدمج النسخة المحلية حتى لا يختفي طلب أُنشئ للتو ولم تكتمل مزامنته بعد.
 * - يمنع الطلبات المتزامنة ويفرض فترة أدنى بين المحاولات حتى لا نُثقل الخادم
 *   عند التنقل السريع بين الصفحات أو تغيير التبويب.
 */

import { getJson } from "@/lib/api/client"
import { SESSION_STORAGE_KEY, getCurrentUser } from "@/lib/auth/auth"
import { brandScopedKey, readActiveBrand } from "@/lib/brand/brand"
import {
  CUSTOMERS_STORAGE_KEY,
  CUSTOMERS_UPDATED_EVENT,
  ORDERS_STORAGE_KEY,
  ORDERS_UPDATED_EVENT,
  compactOrdersForStorage,
  type CustomerProfile,
  type OrderRecord,
} from "@/lib/checkout/orders"
import { REVIEWS_STORAGE_KEY, REVIEWS_UPDATED_EVENT } from "@/lib/reviews/store"

/** يُطلق يدوياً لطلب تحديث فوري (زر «تحديث الطلبات»). */
export const ADMIN_DATA_REFRESH_EVENT = "mirad:admin-data-refresh"
/** يُطلق بعد كل مزامنة ناجحة. */
export const ADMIN_DATA_SYNCED_EVENT = "mirad:admin-data-synced"

/** أقل مدة بين مزامنتين تلقائيتين (الطلب اليدوي يتجاوزها). */
export const ADMIN_SYNC_MIN_INTERVAL_MS = 8_000

type BootstrapPayload = {
  brand?: string
  orders?: OrderRecord[]
  customers?: CustomerProfile[]
  reviews?: unknown[]
}

export type AdminSyncResult = {
  ok: boolean
  status: number
  orders?: number
  skipped?: boolean
  error?: string
}

let inFlight: { brand: "mirad" | "dreyyoo"; promise: Promise<AdminSyncResult> } | null = null
let lastSyncAt = 0

function readArray<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as T[]) : []
  } catch {
    return []
  }
}

function writeArray(key: string, value: unknown, event: string): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new Event(event))
  } catch {
    // تجاهل تعذّر التخزين
  }
}

/**
 * تحديث فوري لبيانات اللوحة. `force` يتجاوز الفترة الدنيا (زر التحديث اليدوي).
 * لا يرمي أخطاء أبداً: يعيد نتيجة واضحة للواجهة.
 */
export function refreshAdminData(
  options: { force?: boolean; brand?: "mirad" | "dreyyoo" } = {},
): Promise<AdminSyncResult> {
  if (typeof window === "undefined") {
    return Promise.resolve({ ok: false, status: 0, error: "غير متاح خارج المتصفح." })
  }
  const brand = options.brand ?? readActiveBrand() ?? "mirad"
  if (inFlight && inFlight.brand === brand) return inFlight.promise
  if (!options.force && Date.now() - lastSyncAt < ADMIN_SYNC_MIN_INTERVAL_MS) {
    return Promise.resolve({ ok: true, status: 0, skipped: true })
  }

  const task = (async (): Promise<AdminSyncResult> => {
    try {
      const result = await getJson<BootstrapPayload>(`/api/admin/bootstrap?brand=${brand}`)
      if (result.status === 401) {
        try {
          window.localStorage.removeItem(SESSION_STORAGE_KEY)
        } catch {
          // تجاهل
        }
        window.location.replace("/admin/login/")
        return { ok: false, status: 401, error: "انتهت جلسة الدخول." }
      }
      if (!result.ok || !result.data) {
        return {
          ok: false,
          status: result.status,
          error: "تعذّر تحديث البيانات من الخادم. تحقّقي من الاتصال.",
        }
      }

      const payload = result.data
      if (payload.brand && payload.brand !== brand) {
        return { ok: true, status: 200, skipped: true }
      }
      let ordersCount: number | undefined

      if (Array.isArray(payload.orders)) {
        const localOrders = readArray<OrderRecord>(ORDERS_STORAGE_KEY)
        const orderKey = (order: OrderRecord) =>
          `${order.brand_id === "dreyyoo" ? "dreyyoo" : "mirad"}:${order.order_number}`
        const localByNumber = new Map(localOrders.map((order) => [orderKey(order), order]))
        // لا نطمس تحديثاً محلياً أحدث من نسخة الخادم (مثل تغيير حالة لم تكتمل مزامنته).
        const merged = payload.orders.map((serverOrder) => {
          const local = localByNumber.get(orderKey(serverOrder))
          if (
            local &&
            local.updated_at &&
            serverOrder.updated_at &&
            local.updated_at > serverOrder.updated_at
          ) {
            return local
          }
          return serverOrder
        })
        for (const order of localOrders) {
          if (!merged.some((entry) => orderKey(entry) === orderKey(order))) {
            merged.push(order)
          }
        }
        ordersCount = merged.length
        // لا إيصالات Base64 في التخزين (قد تمنع الحفظ على الهاتف)، وبحد أقصى 500 طلب.
        writeArray(
          ORDERS_STORAGE_KEY,
          compactOrdersForStorage(merged).slice(0, 500),
          ORDERS_UPDATED_EVENT,
        )
      }

      if (Array.isArray(payload.customers)) {
        const merged = [...payload.customers]
        const customerKey = (customer: CustomerProfile) =>
          `${customer.brand_id === "dreyyoo" ? "dreyyoo" : "mirad"}:${customer.phone}`
        for (const customer of readArray<CustomerProfile>(CUSTOMERS_STORAGE_KEY)) {
          if (!merged.some((entry) => customerKey(entry) === customerKey(customer))) {
            merged.push(customer)
          }
        }
        writeArray(CUSTOMERS_STORAGE_KEY, merged, CUSTOMERS_UPDATED_EVENT)
      }

      if (Array.isArray(payload.reviews) && payload.reviews.length > 0) {
        writeArray(brandScopedKey(REVIEWS_STORAGE_KEY, brand), payload.reviews, REVIEWS_UPDATED_EVENT)
      }

      lastSyncAt = Date.now()
      window.dispatchEvent(new Event(ADMIN_DATA_SYNCED_EVENT))
      return { ok: true, status: 200, orders: ordersCount }
    } catch {
      return { ok: false, status: 0, error: "تعذّر تحديث البيانات من الخادم." }
    }
  })()

  inFlight = {
    brand,
    promise: task.finally(() => {
      inFlight = null
    }),
  }
  return inFlight.promise
}

/** هل توجد جلسة إدارية محلية؟ (بوابة بدء المزامنة). */
export function hasAdminSession(): boolean {
  return Boolean(getCurrentUser())
}
