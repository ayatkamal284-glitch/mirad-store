"use client"

import { useEffect, useMemo, useState } from "react"
import { ORDERS_STORAGE_KEY, ORDERS_UPDATED_EVENT, type OrderRecord } from "@/lib/checkout/orders"
import { formatEGP } from "@/lib/shipping/egypt"

function readLocalOrders(): OrderRecord[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function getOrderPhoneDigits(order: OrderRecord): string {
  const anyOrder = order as unknown as Record<string, unknown>
  const rawPhone =
    anyOrder.phone ??
    anyOrder.customer_phone ??
    (typeof anyOrder.customer === "object" && anyOrder.customer !== null
      ? (anyOrder.customer as Record<string, unknown>).phone
      : "") ??
    ""
  return String(rawPhone).replace(/\D+/g, "")
}

function getOrderTotal(order: OrderRecord): number {
  const anyOrder = order as unknown as Record<string, unknown>
  const rawTotal = anyOrder.total_egp ?? anyOrder.grand_total ?? anyOrder.total ?? 0
  const num = Number(rawTotal)
  return Number.isFinite(num) ? num : 0
}

function getReceiptBadge(order: OrderRecord): { label: string; style: string } {
  const anyOrder = order as unknown as Record<string, unknown>
  const status = String(anyOrder.receipt_status ?? anyOrder.receiptStatus ?? "").toLowerCase()
  const hasReceipt = Boolean(
    anyOrder.receipt_url ||
      anyOrder.receiptUrl ||
      anyOrder.receipt_data_url ||
      anyOrder.receiptDataUrl ||
      anyOrder.receipt_file_name
  )
  const orderStatus = String(order.status ?? "").toLowerCase()

  if (status.includes("confirm") || status.includes("approv") || orderStatus.includes("confirm") || orderStatus.includes("deliver")) {
    return { label: "تم التأكيد", style: "bg-emerald-50 text-emerald-800 border-emerald-200" }
  }
  if (status.includes("review") || status.includes("pending") || hasReceipt) {
    return { label: hasReceipt ? "تم الإرفاق • قيد المراجعة" : "قيد المراجعة", style: "bg-amber-50 text-amber-800 border-amber-200" }
  }
  return { label: "لم يُرفق إيصال بعد", style: "bg-stone-100 text-gray-700 border-gray-200" }
}

export function OrderTrackerCard() {
  const [query, setQuery] = useState("")
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [searched, setSearched] = useState(false)

  useEffect(() => {
    setOrders(readLocalOrders())
    const onUpdate = () => setOrders(readLocalOrders())
    window.addEventListener(ORDERS_UPDATED_EVENT, onUpdate)
    window.addEventListener("storage", onUpdate)
    return () => {
      window.removeEventListener(ORDERS_UPDATED_EVENT, onUpdate)
      window.removeEventListener("storage", onUpdate)
    }
  }, [])

  const matches = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return []
    const digitsOnly = trimmed.replace(/\D+/g, "")
    return orders.filter((entry) => {
      const orderNum = String(entry.order_number ?? "").toLowerCase()
      const customerPhone = getOrderPhoneDigits(entry)
      const matchOrder = orderNum.includes(trimmed)
      const matchPhone = digitsOnly.length >= 6 && customerPhone.includes(digitsOnly)
      return matchOrder || matchPhone
    })
  }, [orders, query])

  return (
    <section id="track-order" className="mx-auto max-w-4xl px-4 py-10">
      <div className="rounded-brand border border-black/10 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-primary-950">تتبّعي طلبك وحالة الإيصال</h2>
        <p className="mt-1 text-xs text-gray-600">
          اكتبي رقم الطلب أو رقم الهاتف المسجّل في الطلب لمعرفة الحالة وحالة الإيصال بوضوح.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            setSearched(true)
          }}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSearched(true)
            }}
            placeholder="مثال: ORD-102 أو 010xxxxxxxx"
            className="flex-1 rounded-brand border border-gray-300 px-4 py-2.5 text-sm text-gray-900 focus:border-primary-700 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-brand bg-primary-800 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-primary-700"
          >
            بحث عن الطلب
          </button>
        </form>

        {searched && query.trim().length > 0 && (
          <div className="mt-5 space-y-3">
            {matches.length === 0 ? (
              <p className="rounded-brand border border-dashed border-gray-200 bg-stone-50 p-4 text-center text-xs text-gray-600">
                لم يتم العثور على طلب مطابق لبيانات البحث الحالية على هذا الجهاز.
              </p>
            ) : (
              matches.map((entry, idx) => {
                const receipt = getReceiptBadge(entry)
                const totalAmount = getOrderTotal(entry)
                return (
                  <div
                    key={`${entry.brand_id ?? "mirad"}-${entry.order_number ?? idx}`}
                    className="rounded-brand border border-black/10 bg-stone-50/70 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-primary-950 text-sm numeric">
                        طلب #{entry.order_number}
                      </div>
                      <span className={`rounded-full border px-3 py-1 font-bold ${receipt.style}`}>
                        الإيصال: {receipt.label}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-gray-700">
                      <span>الحالة: {entry.status || "قيد التجهيز"}</span>
                      {totalAmount > 0 && (
                        <span className="font-bold text-primary-900 numeric">
                          الإجمالي: {formatEGP(totalAmount)}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
    </section>
  )
}
