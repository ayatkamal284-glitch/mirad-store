/**
 * تسجيل الطلبات وملفات العميلات — متوافق مع التصدير الثابت.
 *
 * التدفق:
 * 1) يُبنى الطلب ويُحفظ محلياً في localStorage (بديل آمن يعمل دائماً).
 * 2) يُحدَّث ملف العميلة (إنشاء أو تحديث) بمفتاح رقم الهاتف.
 * 3) يُحاول إرسال الطلب وملف العميلة إلى الـ API الخلفي إن كان متاحاً.
 *
 * عقد الـ API المتوقع (Cloudflare Pages Functions / أي خادم):
 *   POST /api/orders      { brand_id, order, customer }
 *   POST /api/customers   { brand_id, customer }
 *   POST /api/receipts    { brand_id, order_number, file_name, content_type, data_url }
 *
 * لا يُشترط وجود API لتسجيل الطلب؛ الواجهة الثابتة تعمل بالكامل محلياً.
 */

import { apiUrl, postJson, postJsonResult } from "@/lib/api/client"
import type { CartItem } from "@/lib/cart/cart"
import { getActiveBrand, isBrandId, type BrandId } from "@/lib/brand/brand"

export const ORDERS_STORAGE_KEY = "mirad_orders"

/**
 * مفتاح موحّد لصف الطلب: البراند + رقم الطلب.
 * أرقام الطلبات قد تتشابه بين البراندين، فالمفتاح المركّب يمنع أي تداخل
 * في العرض أو الدمج أو التحديث داخل لوحة التحكم.
 */
export function orderRowKey(order: Pick<OrderRecord, "brand_id" | "order_number">): string {
  const brand: BrandId = order.brand_id === "dreyyoo" ? "dreyyoo" : "mirad"
  return `${brand}:${order.order_number}`
}
export const CUSTOMERS_STORAGE_KEY = "mirad_customers"
export const ORDERS_UPDATED_EVENT = "mirad:orders-updated"
export const CUSTOMERS_UPDATED_EVENT = "mirad:customers-updated"
export const MAX_RECEIPT_BYTES = 4 * 1024 * 1024

export type PaymentMethod = "cash_on_delivery" | "wallet"
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded"

export type OrderLine = {
  id: number
  type: "product" | "package"
  brand_id?: BrandId
  section?: string
  name: string
  variantId: string
  variantLabel: string
  sku: string
  unitPrice: number
  compareAtPrice: number | null
  quantity: number
  freeShipping: boolean
  lineTotal: number
}

export type OrderRecord = {
  id: string
  order_number: string
  brand_id: BrandId
  status: OrderStatus
  payment_method: PaymentMethod
  payment_status: PaymentStatus
  payment_reference: string | null
  /** صورة الإيصال كـ Data URL — تُحفظ محلياً وتُرسل للـ API عند توفره. */
  receipt_data_url: string | null
  subtotal: number
  discount_amount: number
  shipping_amount: number
  total_amount: number
  coupon_code: string | null
  province: string
  city: string
  address_detail: string
  customer_name_ar: string
  customer_email: string
  customer_phone: string
  notes_ar: string
  shipping_company?: string
  tracking_number?: string
  delivery_notes?: string
  items: OrderLine[]
  created_at: string
  updated_at: string
}

export type CustomerProfile = {
  id: string
  brand_id?: BrandId
  name: string
  phone: string
  email: string
  province: string
  city: string
  address_detail: string
  orders_count: number
  total_spent: number
  first_order_at: string
  last_order_at: string
  order_numbers: string[]
}

export type PlaceOrderInput = {
  customer_name_ar: string
  customer_phone: string
  customer_email: string
  province: string
  city: string
  address_detail: string
  notes_ar: string
  delivery_notes?: string
  payment_method: PaymentMethod
  payment_reference: string | null
  receipt_data_url: string | null
  coupon_code: string | null
  items: CartItem[]
  subtotal: number
  discount_amount: number
  shipping_amount: number
  total_amount: number
}

/**
 * رسالة ودّية للعميلة بدل نصوص الأخطاء التقنية (قاعدة البيانات، الـ API، ...).
 * تُستخدم في صفحة النجاح وعند إعادة المحاولة.
 */
export function friendlyOrderSyncError(raw: string | null | undefined): string {
  const message = (raw ?? "").trim()
  if (/قاعدة البيانات|DATABASE|postgres|مربوطة|Vercel|SQL/i.test(message)) {
    return "تعذّر إرسال الطلب الآن. طلبك محفوظ على جهازك بأمان: أعيدي المحاولة بعد لحظات أو أرسليه عبر واتساب وسنؤكده لك."
  }
  if (/تجاوز الحد|429|محاولات كثيرة/i.test(message)) {
    return "محاولات كثيرة في وقت قصير. انتظري دقيقة ثم أعيدي الإرسال، أو أرسلي الطلب عبر واتساب."
  }
  if (!message) {
    return "تعذّر إرسال الطلب الآن. أعيدي المحاولة أو أرسليه عبر واتساب."
  }
  return message
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown, event?: string): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    if (event) window.dispatchEvent(new Event(event))
  } catch {
    // تجاهل تعذر التخزين
  }
}

export function generateOrderNumber(): string {
  const now = new Date()
  const date =
    String(now.getFullYear()).slice(2) +
    String(now.getMonth() + 1).padStart(2, "0") +
    String(now.getDate()).padStart(2, "0")
  const time =
    String(now.getHours()).padStart(2, "0") + String(now.getMinutes()).padStart(2, "0")
  const random = Math.floor(1000 + Math.random() * 9000)
  // بادئة خاصة بكل براند حتى يُميَّز رقم الطلب بهويته الأصلية.
  // الوقت بالدقائق + 4 أرقام عشوائية يقلل احتمال التكرار بين الطلبات بشدة.
  const prefix = getActiveBrand() === "dreyyoo" ? "DRE" : "MRD"
  return `${prefix}-${date}-${time}-${random}`
}

export function toOrderLines(items: CartItem[]): OrderLine[] {
  return items.map((item) => ({
    id: item.id,
    type: item.type,
    brand_id: item.brand_id,
    section: item.section,
    name: item.name,
    variantId: item.variantId,
    variantLabel: item.variantLabel,
    sku: item.sku,
    unitPrice: item.unitPrice,
    compareAtPrice: item.compareAtPrice,
    quantity: item.quantity,
    freeShipping: item.freeShipping,
    lineTotal: item.unitPrice * item.quantity,
  }))
}

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

/** تطبيع دفاعي لسجلات الطلبات المحلية (يدعم طلبات المرحلة الثالثة والقديمة). */
function normalizeOrderRecord(raw: unknown): OrderRecord | null {
  if (!raw || typeof raw !== "object") return null
  const entry = raw as Record<string, unknown>
  if (typeof entry.order_number !== "string" || !entry.order_number.trim()) return null

  const status = ORDER_STATUSES.includes(entry.status as OrderStatus)
    ? (entry.status as OrderStatus)
    : "pending"
  const brand: BrandId = isBrandId(entry.brand_id) ? entry.brand_id : "mirad"
  const items = Array.isArray(entry.items)
    ? (entry.items.filter((item) => Boolean(item) && typeof item === "object") as OrderLine[]).map(
        (item) => ({
          ...item,
          brand_id: isBrandId(item.brand_id) ? item.brand_id : brand,
        }),
      )
    : []
  const now = new Date().toISOString()

  return {
    id: typeof entry.id === "string" ? entry.id : entry.order_number,
    order_number: entry.order_number,
    brand_id: brand,
    status,
    payment_method: entry.payment_method === "wallet" ? "wallet" : "cash_on_delivery",
    payment_status:
      entry.payment_status === "paid" ||
      entry.payment_status === "failed" ||
      entry.payment_status === "refunded"
        ? (entry.payment_status as PaymentStatus)
        : "pending",
    payment_reference:
      typeof entry.payment_reference === "string" ? entry.payment_reference : null,
    receipt_data_url:
      typeof entry.receipt_data_url === "string" ? entry.receipt_data_url : null,
    subtotal: safeNumber(entry.subtotal),
    discount_amount: safeNumber(entry.discount_amount),
    shipping_amount: safeNumber(entry.shipping_amount),
    total_amount: safeNumber(entry.total_amount),
    coupon_code: typeof entry.coupon_code === "string" ? entry.coupon_code : null,
    province: typeof entry.province === "string" ? entry.province : "",
    city: typeof entry.city === "string" ? entry.city : "",
    address_detail:
      typeof entry.address_detail === "string" ? entry.address_detail : "",
    customer_name_ar:
      typeof entry.customer_name_ar === "string" ? entry.customer_name_ar : "عميلة مِيرَاد",
    customer_email:
      typeof entry.customer_email === "string" ? entry.customer_email : "",
    customer_phone:
      typeof entry.customer_phone === "string" ? entry.customer_phone : "",
    notes_ar: typeof entry.notes_ar === "string" ? entry.notes_ar : "",
    items,
    created_at: typeof entry.created_at === "string" ? entry.created_at : now,
    updated_at: typeof entry.updated_at === "string" ? entry.updated_at : now,
  }
}

export function readOrders(): OrderRecord[] {
  if (typeof window === "undefined") return []
  const parsed = readJson<unknown>(ORDERS_STORAGE_KEY, [])
  if (!Array.isArray(parsed)) return []
  return parsed
    .map(normalizeOrderRecord)
    .filter((order): order is OrderRecord => order !== null)
}

/**
 * يزيل إيصالات Base64 الضخمة قبل الحفظ المحلي.
 * الإيصال يبقى في الذاكرة للجلسة الحالية ولدى الخادم بعد الرفع،
 * وحفظه محلياً كان يملأ التخزين على الموبايل فيفشل حفظ الطلبات الجديدة.
 */
export function compactOrdersForStorage(orders: OrderRecord[]): OrderRecord[] {
  return orders.map((order) =>
    typeof order.receipt_data_url === "string" && order.receipt_data_url.startsWith("data:")
      ? { ...order, receipt_data_url: null }
      : order,
  )
}

export function readCustomers(): CustomerProfile[] {
  if (typeof window === "undefined") return []
  const parsed = readJson<unknown>(CUSTOMERS_STORAGE_KEY, [])
  if (!Array.isArray(parsed)) return []
  return parsed.filter(
    (entry): entry is CustomerProfile =>
      Boolean(entry) && typeof entry === "object" && typeof (entry as CustomerProfile).phone === "string",
  )
}

/**
 * تحديث حالة طلب محلياً فوراً، مع محاولة مزامنة اختيارية مع الـ API.
 * يُستخدم في لوحة التحكم (المدير العام والمشرف على حد سواء).
 */
export function updateOrderStatus(
  orderNumber: string,
  status: OrderStatus,
  brand?: string,
): OrderRecord | null {
  if (typeof window === "undefined") return null
  const orders = readOrders()
  // رقم الطلب قد يتكرر بين البراندين، فيُحدَّد الصف بالبراند أيضاً.
  const index = orders.findIndex(
    (order) => order.order_number === orderNumber && (!brand || order.brand_id === brand),
  )
  if (index < 0) return null

  const updated: OrderRecord = {
    ...orders[index],
    status,
    updated_at: new Date().toISOString(),
  }
  orders[index] = updated
  writeJson(ORDERS_STORAGE_KEY, compactOrdersForStorage(orders), ORDERS_UPDATED_EVENT)
  void postJson("/api/orders/status", {
    brand_id: orders[index].brand_id,
    order_number: orderNumber,
    status,
  })
  return updated
}

/** تحديث حالة الدفع (مثلاً: تأكيد تحصيل المحفظة). */
export function updateOrderPaymentStatus(
  orderNumber: string,
  paymentStatus: PaymentStatus,
  brand?: string,
): OrderRecord | null {
  if (typeof window === "undefined") return null
  const orders = readOrders()
  const index = orders.findIndex(
    (order) => order.order_number === orderNumber && (!brand || order.brand_id === brand),
  )
  if (index < 0) return null

  const updated: OrderRecord = {
    ...orders[index],
    payment_status: paymentStatus,
    updated_at: new Date().toISOString(),
  }
  orders[index] = updated
  writeJson(ORDERS_STORAGE_KEY, compactOrdersForStorage(orders), ORDERS_UPDATED_EVENT)
  void postJson("/api/orders/payment-status", {
    brand_id: orders[index].brand_id,
    order_number: orderNumber,
    payment_status: paymentStatus,
  })
  return updated
}

/** كل طلبات عميلة واحدة بحسب رقم الهاتف (الأحدث أولاً). */
export function getOrdersForCustomer(
  phone: string,
  brand: BrandId = getActiveBrand(),
): OrderRecord[] {
  const target = normalizePhone(phone)
  if (!target) return []
  return readOrders()
    .filter(
      (order) =>
        normalizePhone(order.customer_phone) === target &&
        (order.brand_id === "dreyyoo" ? "dreyyoo" : "mirad") === brand,
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "")
  return digits || phone.trim()
}

export function getCustomerByPhone(
  phone: string,
  brand: BrandId = getActiveBrand(),
): CustomerProfile | null {
  const target = normalizePhone(phone)
  if (!target) return null
  // لا تُسترجع بيانات عميلة براند آخر حتى مع تطابق الرقم.
  return (
    readCustomers().find(
      (customer) =>
        normalizePhone(customer.phone) === target &&
        (customer.brand_id === "dreyyoo" ? "dreyyoo" : "mirad") === brand,
    ) ?? null
  )
}

function upsertCustomer(input: PlaceOrderInput, orderNumber: string, total: number): CustomerProfile {
  const customers = readCustomers()
  const phoneKey = normalizePhone(input.customer_phone)
  const activeBrand = getActiveBrand()
  // المطابقة بالهاتف والبراند معاً: لا يُحدَّث ملف عميلة البراند الآخر.
  const index = customers.findIndex(
    (customer) =>
      normalizePhone(customer.phone) === phoneKey &&
      (customer.brand_id === "dreyyoo" ? "dreyyoo" : "mirad") === activeBrand,
  )
  const now = new Date().toISOString()

  if (index >= 0) {
    const existing = customers[index]
    const updated: CustomerProfile = {
      ...existing,
      name: input.customer_name_ar || existing.name,
      email: input.customer_email || existing.email,
      province: input.province || existing.province,
      city: input.city || existing.city,
      address_detail: input.address_detail || existing.address_detail,
      orders_count: existing.orders_count + 1,
      total_spent: existing.total_spent + total,
      last_order_at: now,
      order_numbers: [orderNumber, ...existing.order_numbers].slice(0, 50),
    }
    customers[index] = updated
    writeJson(CUSTOMERS_STORAGE_KEY, customers, CUSTOMERS_UPDATED_EVENT)
    return updated
  }

  const created: CustomerProfile = {
    id: phoneKey || `guest-${Date.now()}`,
    brand_id: getActiveBrand(),
    name: input.customer_name_ar,
    phone: input.customer_phone,
    email: input.customer_email,
    province: input.province,
    city: input.city,
    address_detail: input.address_detail,
    orders_count: 1,
    total_spent: total,
    first_order_at: now,
    last_order_at: now,
    order_numbers: [orderNumber],
  }
  customers.unshift(created)
  writeJson(CUSTOMERS_STORAGE_KEY, customers, CUSTOMERS_UPDATED_EVENT)
  return created
}

/** يقرأ نوع MIME من Data URL لبناء بيانات الرفع للـ API. */
function describeDataUrl(dataUrl: string | null): { contentType: string; fileName: string } {
  const match = dataUrl?.match(/^data:([^;,]+)[;,]/)
  const contentType = match?.[1] ?? "image/jpeg"
  const extension =
    contentType === "image/png"
      ? "png"
      : contentType === "image/webp"
        ? "webp"
        : contentType === "image/gif"
          ? "gif"
          : "jpg"
  return { contentType, fileName: `receipt.${extension}` }
}

/**
 * يسجّل الطلب محلياً فوراً (بدون انتظار تأكيد واتساب)، ويحدّث ملف العميلة،
 * ثم يحاول مزامنة الطلب والملف والإيصال مع الـ API إن كان متاحاً.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<{
  order: OrderRecord
  customer: CustomerProfile
  synced: boolean
  syncError: string | null
}> {
  const now = new Date().toISOString()
  const orderNumber = generateOrderNumber()
  const total = Math.max(0, input.total_amount)

  const order: OrderRecord = {
    id: orderNumber,
    order_number: orderNumber,
    brand_id: getActiveBrand(),
    status: "pending",
    payment_method: input.payment_method,
    payment_status: input.payment_method === "wallet" ? "pending" : "pending",
    payment_reference: input.payment_reference,
    receipt_data_url: input.receipt_data_url,
    subtotal: input.subtotal,
    discount_amount: input.discount_amount,
    shipping_amount: input.shipping_amount,
    total_amount: total,
    coupon_code: input.coupon_code,
    province: input.province,
    city: input.city,
    address_detail: input.address_detail,
    customer_name_ar: input.customer_name_ar,
    customer_email: input.customer_email,
    customer_phone: input.customer_phone,
    notes_ar: input.notes_ar,
    items: toOrderLines(input.items),
    created_at: now,
    updated_at: now,
  }

  // 1) حفظ محلي فوري — يظهر مباشرة في لوحة التحكم المحلية.
  // الإيصال Base64 لا يُحفظ محلياً (قد يتجاوز حد التخزين على الموبايل فيفشل الحفظ كله)،
  // ويُرفع للخادم منفصلاً؛ النسخة المعادة للواجهة تحتفظ به لإعادة المحاولة في نفس الجلسة.
  const existingOrders = readOrders()
  const persistedOrder = { ...order, receipt_data_url: null }
  const nextOrders = compactOrdersForStorage([persistedOrder, ...existingOrders]).slice(0, 100)
  writeJson(ORDERS_STORAGE_KEY, nextOrders, ORDERS_UPDATED_EVENT)

  // 2) تحديث/إنشاء ملف العميلة
  const customer = upsertCustomer(input, orderNumber, total)

  // 3) مزامنة الطلب مع الـ API — ننتظر الطلب فقط (بمهلة) حتى لا تعلّق صفحة النجاح.
  //    الإيصال لا يُرسل داخل الطلب لأنه Base64 كبير؛ يُرفع منفصلاً ويُربط في الخادم.
  const syncResult = await postJsonResult<{ error?: string }>("/api/orders", {
    brand_id: order.brand_id,
    order: { ...order, receipt_data_url: null },
    customer,
  })
  const synced = syncResult.ok
  const syncError = synced
    ? null
    : friendlyOrderSyncError(
        syncResult.data?.error ??
          (syncResult.status === 0
            ? "تعذّر الاتصال بالخادم. تحقّقي من الشبكة وحاولي مرة أخرى."
            : "تعذّر حفظ الطلب في الخادم."),
      )

  if (synced) {
    // مزامنة ملف العميلة والإيصال في الخلفية.
    void postJson("/api/customers", { brand_id: customer.brand_id ?? order.brand_id, customer })
    if (input.receipt_data_url) void uploadReceipt(order, input.receipt_data_url)
  }

  return { order, customer, synced, syncError }
}

/** يحوّل Data URL إلى Blob لإرساله multipart (أصغر من Base64 بنحو الثلث). */
function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, base64] = dataUrl.split(",")
  const mime = meta.match(/^data:([^;]+)/)?.[1] ?? "image/jpeg"
  const binary = atob(base64 ?? "")
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return new Blob([bytes], { type: mime })
}

/**
 * رفع إيصال الدفع في الخلفية وربطه بالطلب (لا يعطّل الواجهة).
 * يُرسل multipart بدل JSON Base64 لتجنب تجاوز حد جسم الطلب في الاستضافة.
 */
async function uploadReceipt(order: OrderRecord, dataUrl: string): Promise<boolean> {
  const meta = describeDataUrl(dataUrl)
  try {
    const blob = dataUrlToBlob(dataUrl)
    const form = new FormData()
    form.append("order_number", order.order_number)
    form.append("customer_phone", order.customer_phone)
    form.append("brand_id", order.brand_id)
    form.append("file", new File([blob], meta.fileName, { type: blob.type || meta.contentType }))

    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 30_000)
    try {
      const response = await fetch(apiUrl("/api/receipts"), {
        method: "POST",
        body: form,
        credentials: "same-origin",
        signal: controller.signal,
      })
      if (response.ok) {
        order.receipt_data_url = dataUrl
        if (typeof window !== "undefined") {
          const current = readOrders()
          const updated = current.map((item) =>
            item.order_number === order.order_number && item.brand_id === order.brand_id
              ? { ...item, receipt_data_url: dataUrl }
              : item,
          )
          writeJson(ORDERS_STORAGE_KEY, compactOrdersForStorage(updated), ORDERS_UPDATED_EVENT)
        }
      }
      return response.ok
    } finally {
      window.clearTimeout(timer)
    }
  } catch {
    return false
  }
}

/**
 * إعادة إرسال طلب محفوظ محلياً إلى الخادم (زر إعادة المحاولة في صفحة النجاح).
 */
export async function syncOrder(
  order: OrderRecord,
  customer?: CustomerProfile | null,
): Promise<{ ok: boolean; error: string | null }> {
  const result = await postJsonResult<{ error?: string }>("/api/orders", {
    brand_id: order.brand_id,
    order: { ...order, receipt_data_url: null },
    customer: customer ?? undefined,
  })
  if (!result.ok) {
    return {
      ok: false,
      error: friendlyOrderSyncError(
        result.data?.error ??
          (result.status === 0
            ? "تعذّر الاتصال بالخادم. تحقّقي من الشبكة وحاولي مرة أخرى."
            : "تعذّر حفظ الطلب في الخادم."),
      ),
    }
  }
  if (customer) {
    void postJson("/api/customers", { brand_id: customer.brand_id ?? order.brand_id, customer })
  }
  if (order.receipt_data_url) void uploadReceipt(order, order.receipt_data_url)
  return { ok: true, error: null }
}

/** تحويل ملف صورة إلى Data URL مع فحص النوع والحجم. */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("الملف يجب أن يكون صورة"))
      return
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      reject(new Error("حجم الصورة أكبر من 4 ميجابايت"))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ""))
    reader.onerror = () => reject(new Error("تعذّر قراءة الصورة"))
    reader.readAsDataURL(file)
  })
}
