"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  getCurrentUser,
  hasPermission,
  type SessionUser,
} from "@/lib/auth/auth"
import {
  ORDERS_UPDATED_EVENT,
  orderRowKey,
  readOrders,
  updateOrderPaymentStatus,
  updateOrderStatus,
  type OrderRecord,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/checkout/orders"
import {
  ORDER_STATUS_FLOW,
  ORDER_STATUS_META,
  ORDER_STATUS_TRANSITIONS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_CLASSES,
  PAYMENT_STATUS_LABELS,
  canTransitionOrderStatus,
  orderStatusClass,
  orderStatusLabel,
} from "@/lib/admin/order-status"
import {
  buildOrderWhatsAppUrl,
  formatDateAr,
  formatDateTimeAr,
  formatEGPAr,
} from "@/lib/admin/order-actions"
import { printOrderInvoice, printShippingLabel } from "@/lib/admin/print"
import { ADMIN_DATA_SYNCED_EVENT, refreshAdminData, type AdminSyncResult } from "@/lib/admin/admin-sync"
import { postJson } from "@/lib/api/client"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import {
  ORDER_CHANNEL_META,
  classifyOrder,
  type OrderChannel,
} from "@/lib/admin/order-classification"
import { reopenAdminGateway } from "@/lib/admin/gateway"

type Filter = "all" | OrderStatus

export default function AdminOrdersPage() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [filter, setFilter] = useState<Filter>("all")
  const [channel, setChannel] = useState<"all" | OrderChannel>("all")
  const [search, setSearch] = useState("")
  const [expanded, setExpanded] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null)
  const [brandScope, setBrandScope] = useState<"active" | "all">("active")
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"
  const brandOrders = useMemo(
    () => orders.filter((order) => order.brand_id === activeBrand),
    [orders, activeBrand],
  )
  const otherBrandOrders = useMemo(
    () => orders.filter((order) => order.brand_id !== activeBrand),
    [orders, activeBrand],
  )
  // «كل البراندات»: عرض مدموج للقراءة والمتابعة، وكل إجراء يبقى على براند الطلب نفسه.
  const visibleOrders = brandScope === "all" ? orders : brandOrders

  useEffect(() => {
    const syncAuth = () => setUser(getCurrentUser())
    setUser(getCurrentUser())

    const sync = () => setOrders(readOrders())
    sync()
    const markSynced = () => {
      setOrders(readOrders())
      setLastSyncedAt(Date.now())
    }

    window.addEventListener(ORDERS_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    window.addEventListener("mirad:auth-updated", syncAuth)
    window.addEventListener(ADMIN_DATA_SYNCED_EVENT, markSynced)
    return () => {
      window.removeEventListener(ORDERS_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
      window.removeEventListener("mirad:auth-updated", syncAuth)
      window.removeEventListener(ADMIN_DATA_SYNCED_EVENT, markSynced)
    }
  }, [])

  const handleRefresh = async () => {
    setRefreshing(true)
    const targets: Array<"mirad" | "dreyyoo"> =
      brandScope === "all" ? ["mirad", "dreyyoo"] : [activeBrand]
    let result: AdminSyncResult | null = null
    for (const target of targets) {
      result = await refreshAdminData({ force: true, brand: target })
    }
    setRefreshing(false)
    setOrders(readOrders())
    if (result?.ok) {
      setLastSyncedAt(Date.now())
      setMessage(
        brandScope === "all"
          ? "تم تحديث طلبات البراندين من قاعدة البيانات."
          : result.orders === undefined
            ? "تم تحديث الطلبات من قاعدة البيانات."
            : `تم تحديث الطلبات من قاعدة البيانات (${result.orders} طلب).`,
      )
    } else {
      setMessage(result?.error ?? "تعذّر تحديث الطلبات.")
    }
  }

  const canUpdate = Boolean(user && hasPermission(user, "update_order_status"))
  const canConfirmPayment = Boolean(user && hasPermission(user, "financial_settings"))

  const counts = useMemo(() => {
    const map: Record<Filter, number> = {
      all: visibleOrders.length,
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    }
    for (const order of visibleOrders) {
      map[order.status] += 1
    }
    return map
  }, [visibleOrders])

  const channelCounts = useMemo(() => {
    const map: Record<"all" | OrderChannel, number> = {
      all: visibleOrders.length,
      online: 0,
      shipping: 0,
      mixed: 0,
    }
    for (const order of visibleOrders) map[classifyOrder(order)] += 1
    return map
  }, [visibleOrders])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return [...visibleOrders]
      .filter((order) => (filter === "all" ? true : order.status === filter))
      .filter((order) => (channel === "all" ? true : classifyOrder(order) === channel))
      .filter((order) => {
        if (!term) return true
        return [
          order.order_number,
          order.customer_name_ar,
          order.customer_phone,
          order.customer_email,
          order.province,
          order.city,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term))
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  }, [visibleOrders, filter, channel, search])

  const filteredTotal = filtered
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.total_amount, 0)

  const handleStatusChange = (order: OrderRecord, status: OrderStatus) => {
    if (order.status === status) {
      setMessage("الطلب في هذه الحالة بالفعل.")
      return
    }
    if (!canTransitionOrderStatus(order.status, status)) {
      setMessage(
        `لا يمكن الانتقال من «${orderStatusLabel(order.status)}» إلى «${orderStatusLabel(status)}».`,
      )
      return
    }
    const updated = updateOrderStatus(order.order_number, status, order.brand_id)
    if (updated) {
      // التسليم يعني اكتمال التحصيل: مزامنة حالة الدفع تلقائياً.
      if (status === "delivered" && order.payment_status !== "paid") {
        updateOrderPaymentStatus(order.order_number, "paid", order.brand_id)
      }
      setMessage(
        `تم تحديث الطلب ${order.order_number} إلى «${orderStatusLabel(status)}»${
          status === "delivered" ? " مع تحويل حالة الدفع إلى «تم الدفع»." : "."
        }`,
      )
      setOrders(readOrders())
    } else {
      setMessage("تعذّر تحديث حالة الطلب.")
    }
  }

  const handlePaymentChange = (order: OrderRecord, next: PaymentStatus) => {
    const updated = updateOrderPaymentStatus(order.order_number, next, order.brand_id)
    if (updated) {
      setMessage(
        `تم تحديث حالة الدفع للطلب ${order.order_number} إلى «${PAYMENT_STATUS_LABELS[next]}».`,
      )
      setOrders(readOrders())
    }
  }

  const handlePrint = (kind: "invoice" | "label", order: OrderRecord) => {
    const success =
      kind === "invoice" ? printOrderInvoice(order) : printShippingLabel(order)
    if (!success) {
      setMessage("تعذّر فتح نافذة الطباعة. يرجى السماح بالنوافذ المنبثقة ثم المحاولة.")
    }
  }

  if (!user) return null

  return (
    <main className="arabic">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">إدارة الطلبات</h1>
            <p className="mt-1 text-sm text-gray-600">
              تتبّعي مراحل الطلب، تواصلي مع العميلة، واطبعي الفاتورة أو بوليصة الشحن.
              <span className="mr-2 rounded-full bg-primary-100 px-2 py-0.5 text-[11px] font-bold text-primary-800">
                البراند: {BRANDS[activeBrand].nameAr}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              className="rounded-brand border border-primary-300 bg-primary-700 px-3 py-2 font-bold text-white transition-colors hover:bg-primary-800 disabled:opacity-60"
            >
              {refreshing ? "جاري التحديث..." : "تحديث الطلبات"}
            </button>
            <span className="rounded-brand border border-primary-200 bg-white px-3 py-2 text-gray-600">
              المعروض: <strong className="text-primary-900">{filtered.length}</strong> طلب
            </span>
            <span className="rounded-brand border border-primary-200 bg-white px-3 py-2 text-gray-600">
              القيمة: <strong className="text-primary-900">{formatEGPAr(filteredTotal)}</strong>
            </span>
            <span className="rounded-brand border border-primary-200 bg-white px-3 py-2 text-gray-500">
              {lastSyncedAt
                ? `آخر مزامنة: ${formatDateTimeAr(new Date(lastSyncedAt).toISOString())}`
                : "تحديث تلقائي كل دقيقة"}
            </span>
          </div>
        </header>

        {brandScope === "active" && otherBrandOrders.length > 0 ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-brand border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span>
              يوجد {otherBrandOrders.length} طلب لبراند آخر على هذا الجهاز، وليس ضمن
              البراند النشط.
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[...new Set(otherBrandOrders.map((order) => order.brand_id))].map((brandId) => (
                <button
                  key={brandId}
                  type="button"
                  onClick={() => reopenAdminGateway()}
                  className="rounded-full bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
                >
                  البوابة: التبديل إلى {BRANDS[brandId].nameAr}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {user.role === "moderator" ? (
          <div className="mb-5 rounded-brand border border-blue-200 bg-blue-50 px-4 py-3 text-xs leading-6 text-blue-900">
            صلاحياتك: متابعة الطلبات، تحديث حالاتها، التواصل مع العميلات، وطباعة
            الفاتورة/البوليصة. الإعدادات المالية والتعديلات الجذرية وإدارة المشرفات
            متاحة للمديرة العامة فقط.
          </div>
        ) : null}

        {message ? (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-brand border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">
            <span>{message}</span>
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="text-xs font-medium text-primary-700 hover:underline"
            >
              إخفاء
            </button>
          </div>
        ) : null}

        {/* الفلاتر */}
        <section className="card mb-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-gray-600">نطاق العرض:</span>
            <button
              type="button"
              onClick={() => setBrandScope("active")}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                brandScope === "active"
                  ? "border-primary-700 bg-primary-700 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              البراند النشط ({BRANDS[activeBrand].nameAr})
            </button>
            <button
              type="button"
              onClick={() => setBrandScope("all")}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                brandScope === "all"
                  ? "border-primary-700 bg-primary-700 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              كل البراندات (مدموج)
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === "all"
                  ? "border-primary-700 bg-primary-700 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              الكل ({counts.all})
            </button>
            {ORDER_STATUS_FLOW.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === status
                    ? "border-primary-700 bg-primary-700 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {ORDER_STATUS_META[status].label} ({counts[status]})
              </button>
            ))}
            {counts.confirmed > 0 ? (
              <button
                type="button"
                onClick={() => setFilter("confirmed")}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === "confirmed"
                    ? "border-primary-700 bg-primary-700 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {ORDER_STATUS_META.confirmed.label} ({counts.confirmed})
              </button>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-gray-600">نوع الطلب:</span>
            <button
              type="button"
              onClick={() => setChannel("all")}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                channel === "all"
                  ? "border-primary-700 bg-primary-700 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              الكل ({channelCounts.all})
            </button>
            {(Object.keys(ORDER_CHANNEL_META) as OrderChannel[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setChannel(key)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  channel === key
                    ? "border-primary-700 bg-primary-700 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {ORDER_CHANNEL_META[key].label} ({channelCounts[key]})
              </button>
            ))}
          </div>

          <div className="mt-3">
            <label htmlFor="order-search" className="mb-1 block text-xs font-medium text-gray-600">
              بحث برقم الطلب أو اسم العميلة أو الهاتف أو المحافظة
            </label>
            <input
              id="order-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="input-field"
              placeholder="مثال: MRD-261213 أو DRE-261213 أو 01012345678 أو القاهرة"
            />
          </div>
        </section>

        {/* الجدول */}
        <section className="overflow-hidden rounded-brand border border-primary-200 bg-white shadow-sm">
          {filtered.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <p className="text-lg font-bold text-primary-900">لا توجد طلبات مطابقة</p>
              <p className="mt-2 text-sm text-gray-500">
                {orders.length === 0
                  ? "ستظهر الطلبات هنا فور إتمام أول طلب من صفحة الدفع."
                  : "جرّبي تغيير الفلتر أو كلمة البحث."}
              </p>
              {orders.length === 0 ? (
                <Link href="/" className="btn-primary mt-4">
                  فتح المتجر
                </Link>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-primary-100 bg-primary-50/60 text-right text-xs text-primary-900">
                    <th className="px-3 py-3">رقم الطلب</th>
                    <th className="px-3 py-3">العميلة</th>
                    <th className="px-3 py-3">المحافظة</th>
                    <th className="px-3 py-3">الإجمالي</th>
                    <th className="px-3 py-3">الدفع</th>
                    <th className="px-3 py-3">الحالة</th>
                    <th className="px-3 py-3">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => {
                    const rowKey = orderRowKey(order)
                    const isOpen = expanded === rowKey
                    return (
                      <FragmentRow
                        key={rowKey}
                        order={order}
                        isOpen={isOpen}
                        canUpdate={canUpdate}
                        canConfirmPayment={canConfirmPayment}
                        onToggle={() =>
                          setExpanded(isOpen ? null : rowKey)
                        }
                        onStatusChange={(status) => handleStatusChange(order, status)}
                        onPaymentChange={(next) => handlePaymentChange(order, next)}
                        onPrint={handlePrint}
                      />
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="mt-4 text-xs leading-6 text-gray-500">
          الطلبات تُقرأ مباشرة من قاعدة البيانات: تحديث تلقائي خفيف كل دقيقة أثناء
          فتح الصفحة، وتحديث فوري عند العودة للتبويب أو الضغط على «تحديث الطلبات».
          تحديث الحالة يُحفظ فوراً ويزامن الخادم، وزر واتساب يفتح محادثة مع رقم
          العميلة برسالة جاهزة تتضمن الأصناف والعنوان والإجمالي.
        </p>
      </div>
    </main>
  )
}

function ShippingMetaForm({ order }: { order: OrderRecord }) {
  const [company, setCompany] = useState(order.shipping_company ?? "")
  const [tracking, setTracking] = useState(order.tracking_number ?? "")
  const [notes, setNotes] = useState(order.delivery_notes ?? "")
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle")

  const save = async () => {
    setStatus("saving")
    const ok = await postJson("/api/orders/status", {
      order_number: order.order_number,
      brand_id: order.brand_id,
      shipping_company: company.trim(),
      tracking_number: tracking.trim(),
      delivery_notes: notes.trim(),
    })
    setStatus(ok ? "saved" : "error")
    if (ok) void refreshAdminData({ force: true })
  }

  return (
    <div className="mt-3 rounded-brand border border-gray-100 p-3">
      <h4 className="mb-2 text-xs font-bold text-gray-700">بيانات الشحن والتوصيل</h4>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="block text-[11px] font-medium text-gray-600">
          شركة الشحن
          <input
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            className="input-field py-1"
            placeholder="مثال: شركة الشحن"
          />
        </label>
        <label className="block text-[11px] font-medium text-gray-600">
          رقم التتبع
          <input
            value={tracking}
            onChange={(event) => setTracking(event.target.value)}
            className="input-field py-1"
            dir="ltr"
          />
        </label>
        <label className="block text-[11px] font-medium text-gray-600">
          ملاحظات التوصيل
          <input
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="input-field py-1"
          />
        </label>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void save()}
          disabled={status === "saving"}
          className="rounded-brand bg-primary-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-primary-700 disabled:opacity-50"
        >
          {status === "saving" ? "جارٍ الحفظ..." : "حفظ بيانات الشحن"}
        </button>
        {status === "saved" ? (
          <span className="text-[11px] font-bold text-green-700">تم الحفظ</span>
        ) : null}
        {status === "error" ? (
          <span className="text-[11px] font-bold text-red-700">تعذّر الحفظ</span>
        ) : null}
      </div>
    </div>
  )
}

function FragmentRow({
  order,
  isOpen,
  canUpdate,
  canConfirmPayment,
  onToggle,
  onStatusChange,
  onPaymentChange,
  onPrint,
}: {
  order: OrderRecord
  isOpen: boolean
  canUpdate: boolean
  canConfirmPayment: boolean
  onToggle: () => void
  onStatusChange: (status: OrderStatus) => void
  onPaymentChange: (next: PaymentStatus) => void
  onPrint: (kind: "invoice" | "label", order: OrderRecord) => void
}) {
  const address = [order.province, order.city, order.address_detail].filter(Boolean).join(" — ")
  const [copiedSummary, setCopiedSummary] = useState(false)
    const handleCopySummary = () => {
      const brandLabel = order.brand_id === "dreyyoo" ? "DrEyYoO" : "مِيرَاد"
      const lines = [
        "طلب #" + order.order_number + " (" + brandLabel + ")",
        "العميلة: " + order.customer_name_ar,
        "الهاتف: " + (order.customer_phone || "—"),
        "العنوان: " + (address || "—"),
        ...(order.delivery_notes ? ["ملاحظة التوصيل/الهدية: " + order.delivery_notes] : []),
        ...(order.notes_ar ? ["ملاحظات الطلب: " + order.notes_ar] : []),
        "الإجمالي: " + formatEGPAr(order.total_amount),
      ]
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lines.join("\n")).catch(() => {})
      }
      setCopiedSummary(true)
      setTimeout(() => setCopiedSummary(false), 1800)
    }
    const itemsCount = order.items.reduce((sum, item) => sum + item.quantity, 0)
  const channel = classifyOrder(order)
  const channelMeta = ORDER_CHANNEL_META[channel]
  const allowedStatuses = Array.from(
    new Set<OrderStatus>([order.status, ...ORDER_STATUS_TRANSITIONS[order.status]]),
  )
  const nextPayment: PaymentStatus =
    order.status === "delivered"
      ? order.payment_status === "paid"
        ? "refunded"
        : "paid"
      : order.payment_status === "paid"
        ? "pending"
        : "paid"
  const nextPaymentLabel =
    order.status === "delivered"
      ? order.payment_status === "paid"
        ? "تسجيل استرجاع"
        : "تأكيد الدفع"
      : order.payment_status === "paid"
        ? "إرجاع الدفع لمعلّق"
        : "تأكيد الدفع"

  return (
    <>
      <tr className="border-b border-gray-100 align-top hover:bg-gray-50/60">
        <td className="px-3 py-3">
          <button
            type="button"
            onClick={onToggle}
            className="numeric text-right font-bold text-primary-900 hover:underline"
            dir="ltr"
          >
            {order.order_number}
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500">
            <span className={`rounded-full px-1.5 py-0.5 font-bold ${
              order.brand_id === "dreyyoo"
                ? "bg-accent-100 text-accent-800"
                : "bg-primary-100 text-primary-800"
            }`}>
              {BRANDS[order.brand_id].nameAr}
            </span>
            <span className={`rounded-full border px-1.5 py-0.5 font-bold ${channelMeta.className}`}>
              {channelMeta.label}
            </span>
            <span>{formatDateAr(order.created_at)}</span>
          </div>
        </td>
        <td className="px-3 py-3">
          <div className="font-medium text-gray-900">{order.customer_name_ar}</div>
          <a
            href={`tel:${order.customer_phone}`}
            className="numeric text-[11px] text-gray-500 hover:text-primary-700"
            dir="ltr"
          >
            {order.customer_phone || "—"}
          </a>
        </td>
        <td className="px-3 py-3">
          {order.province || "—"}
          <div className="text-[11px] text-gray-500">{order.city || ""}</div>
        </td>
        <td className="px-3 py-3">
          <div className="font-bold text-primary-950">{formatEGPAr(order.total_amount)}</div>
          <div className="text-[11px] text-gray-500">
            {order.shipping_amount === 0 ? "شحن مجاني" : `شحن ${formatEGPAr(order.shipping_amount)}`}
          </div>
        </td>
        <td className="px-3 py-3">
          <div className="text-xs text-gray-700">{PAYMENT_METHOD_LABELS[order.payment_method]}</div>
          <span
            className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] ${PAYMENT_STATUS_CLASSES[order.payment_status]}`}
          >
            {PAYMENT_STATUS_LABELS[order.payment_status]}
          </span>
          {order.receipt_data_url ? (
            <div className="mt-1 text-[11px] font-medium text-primary-700">إيصال مرفق</div>
          ) : null}
        </td>
        <td className="px-3 py-3">
          {canUpdate ? (
            <select
              value={order.status}
              onChange={(event) => onStatusChange(event.target.value as OrderStatus)}
              className="rounded-brand border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-800"
              aria-label={`حالة الطلب ${order.order_number}`}
            >
              {allowedStatuses.map((status) => (
                <option key={status} value={status}>
                  {ORDER_STATUS_META[status].label}
                  {status === order.status ? " (الحالية)" : ""}
                </option>
              ))}
            </select>
          ) : (
            <span className={`inline-block rounded-full border px-2 py-1 text-[11px] ${orderStatusClass(order.status)}`}>
              {orderStatusLabel(order.status)}
            </span>
          )}
        </td>
        <td className="px-3 py-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={onToggle}
              className="rounded-brand border border-gray-200 px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-100"
            >
              {isOpen ? "إخفاء" : "تفاصيل"}
            </button>
            <a
              href={buildOrderWhatsAppUrl(order)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-brand border border-teal-200 bg-teal-50 px-2 py-1 text-[11px] font-medium text-teal-800 hover:bg-teal-100"
            >
              واتساب
            </a>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="rounded-brand border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-50"
                  >
                    {copiedSummary ? "تم نسخ الملخص ✓" : "نسخ الملخص"}
                  </button>
            <button
              type="button"
              onClick={() => onPrint("invoice", order)}
              className="rounded-brand border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
            >
              فاتورة
            </button>
            <button
              type="button"
              onClick={() => onPrint("label", order)}
              className="rounded-brand border border-primary-200 bg-primary-50 px-2 py-1 text-[11px] font-medium text-primary-800 hover:bg-primary-100"
            >
              بوليصة
            </button>
          </div>
        </td>
      </tr>

      {isOpen ? (
        <tr className="border-b border-primary-100 bg-primary-50/40">
          <td colSpan={7} className="px-4 py-4">
            <p className={`mb-4 rounded-brand border px-3 py-2 text-xs leading-6 ${channelMeta.className}`}>
              <strong className="font-bold">{channelMeta.label}: </strong>
              {channelMeta.hint}
            </p>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* الأصناف */}
              <section className="lg:col-span-2 rounded-brand border border-primary-100 bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-primary-950">
                    أصناف الطلب ({itemsCount} قطعة)
                  </h3>
                  <span className="text-[11px] text-gray-500">
                    {ORDER_STATUS_META[order.status]?.description}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-gray-50 text-right text-gray-600">
                        <th className="px-2 py-2">الصنف</th>
                        <th className="px-2 py-2">الخيار</th>
                        <th className="px-2 py-2">SKU</th>
                        <th className="px-2 py-2">الكمية</th>
                        <th className="px-2 py-2">سعر الوحدة</th>
                        <th className="px-2 py-2">الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-2 py-3 text-center text-gray-500">
                            لا توجد أصناف مسجّلة لهذا الطلب.
                          </td>
                        </tr>
                      ) : (
                        order.items.map((item, index) => {
                          const lineTotal =
                            Number.isFinite(item.lineTotal) && item.lineTotal > 0
                              ? item.lineTotal
                              : (item.unitPrice ?? 0) * (item.quantity ?? 0)
                          return (
                            <tr key={`${order.order_number}-${index}`} className="border-b border-gray-100">
                              <td className="px-2 py-2 font-medium text-gray-800">{item.name}</td>
                              <td className="px-2 py-2 text-gray-600">{item.variantLabel || "—"}</td>
                              <td className="numeric px-2 py-2 text-gray-500" dir="ltr">
                                {item.sku || "—"}
                              </td>
                              <td className="px-2 py-2">{item.quantity}</td>
                              <td className="px-2 py-2">{formatEGPAr(item.unitPrice ?? 0)}</td>
                              <td className="px-2 py-2 font-bold text-primary-900">
                                {formatEGPAr(lineTotal)}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-brand bg-gray-50 p-2">
                    <div className="text-gray-500">المجموع الفرعي</div>
                    <div className="font-bold">{formatEGPAr(order.subtotal)}</div>
                  </div>
                  <div className="rounded-brand bg-gray-50 p-2">
                    <div className="text-gray-500">الخصم</div>
                    <div className="font-bold">
                      {formatEGPAr(order.discount_amount)}
                      {order.coupon_code ? (
                        <span className="numeric mr-1 text-[10px] font-normal text-gray-500" dir="ltr">
                          ({order.coupon_code})
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="rounded-brand bg-gray-50 p-2">
                    <div className="text-gray-500">الشحن</div>
                    <div className="font-bold">
                      {order.shipping_amount === 0 ? "مجاني" : formatEGPAr(order.shipping_amount)}
                    </div>
                  </div>
                  <div className="rounded-brand bg-primary-100 p-2">
                    <div className="text-primary-800">الإجمالي</div>
                    <div className="font-extrabold text-primary-950">
                      {formatEGPAr(order.total_amount)}
                    </div>
                  </div>
                </div>
              </section>

              {/* العميلة والعنوان */}
              <section className="rounded-brand border border-primary-100 bg-white p-3">
                <h3 className="mb-2 text-sm font-bold text-primary-950">العميلة والشحن</h3>
                <p className="text-sm font-medium text-gray-900">{order.customer_name_ar}</p>
                <p className="numeric mt-1 text-xs text-gray-600" dir="ltr">
                  {order.customer_phone || "—"}
                </p>
                {order.customer_email ? (
                  <p className="numeric mt-1 text-xs text-gray-600" dir="ltr">
                    {order.customer_email}
                  </p>
                ) : null}
                <div className="mt-3 rounded-brand bg-gray-50 p-2 text-xs leading-6 text-gray-700">
                  <div>
                    <span className="font-medium text-gray-500">العنوان: </span>
                    {address || "—"}
                  </div>
                  <div>
                    <span className="font-medium text-gray-500">ملاحظات: </span>
                    {order.notes_ar || "لا توجد"}
                  </div>
                  {order.delivery_notes ? (
                    <div className="mt-1 rounded-brand border border-amber-200 bg-amber-50/80 px-2 py-1 text-amber-950">
                      <span className="font-bold">ملاحظة التوصيل / الهدية: </span>
                      {order.delivery_notes}
                    </div>
                  ) : null}
                  {order.payment_reference ? (
                    <div>
                      <span className="font-medium text-gray-500">مرجع الدفع: </span>
                      <span className="numeric" dir="ltr">{order.payment_reference}</span>
                    </div>
                  ) : null}
                  <div>
                    <span className="font-medium text-gray-500">آخر تحديث: </span>
                    {formatDateTimeAr(order.updated_at)}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href="/admin/followups/"
                    className="rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-800 hover:bg-primary-100"
                  >
                    سجل متابعة 4 أسابيع
                  </Link>
                  <a
                    href={buildOrderWhatsAppUrl(order)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-brand bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
                  >
                    مراسلة واتساب
                  </a>
                  {canConfirmPayment && order.payment_method === "wallet" ? (
                    <button
                      type="button"
                      onClick={() => onPaymentChange(nextPayment)}
                      className="rounded-brand border border-primary-300 px-3 py-1.5 text-xs font-medium text-primary-800 hover:bg-primary-50"
                    >
                      {nextPaymentLabel}
                    </button>
                  ) : null}
                </div>

                <ShippingMetaForm order={order} />

                <div className="mt-3 border-t border-gray-100 pt-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-gray-700">إيصال التحويل</h4>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${order.receipt_data_url ? "bg-emerald-100 text-emerald-800" : order.payment_method === "wallet" ? "bg-amber-100 text-amber-800" : "bg-gray-100 text-gray-700"}`}>
                      {order.receipt_data_url ? "تم إرفاق إيصال ✓" : order.payment_method === "wallet" ? "بانتظار الإيصال" : "دفع عند الاستلام"}
                    </span>
                  </div>
                  {order.receipt_data_url ? (
                    <div>
                      <img
                        src={order.receipt_data_url}
                        alt={`إيصال الطلب ${order.order_number}`}
                        className="max-h-40 w-full rounded-brand border border-gray-200 object-contain"
                      />
                      <a
                        href={order.receipt_data_url}
                        download={`receipt-${order.order_number}.png`}
                        className="mt-2 inline-block text-xs font-medium text-primary-700 hover:underline"
                      >
                        تنزيل الإيصال
                      </a>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500">
                      {order.payment_method === "wallet"
                        ? "لا يوجد إيصال مرفق لهذا الطلب."
                        : "الدفع عند الاستلام — لا يتطلب إيصالاً."}
                    </p>
                  )}
                </div>
              </section>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  )
}
