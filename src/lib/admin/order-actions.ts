/**
 * أدوات الطلبات في لوحة التحكم — رسائل واتساب الجاهزة وتنسيق التواريخ والأرقام.
 */

import { formatEGP } from "@/lib/shipping/egypt"
import type { OrderRecord } from "@/lib/checkout/orders"
import { ORDER_STATUS_META, PAYMENT_METHOD_LABELS } from "./order-status"

/** تحويل رقم مصري محلي إلى صيغة دولية لـ wa.me (بدون +). */
export function toWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "")
  if (!digits) return ""
  if (digits.startsWith("20")) return digits
  if (digits.startsWith("0")) return `20${digits.slice(1)}`
  if (digits.length === 10) return `20${digits}`
  return digits
}

/** ملخّص الأصناف في سطر واحد لرسالة واتساب. */
function itemsSummary(order: OrderRecord): string {
  return order.items
    .map((item) => {
      const variant = item.variantLabel ? ` (${item.variantLabel})` : ""
      return `• ${item.name}${variant} × ${item.quantity}`
    })
    .join("\n")
}

/** رسالة تأكيد الطلب والعنوان — جاهزة للإرسال من زر واتساب. */
export function buildOrderWhatsAppMessage(order: OrderRecord): string {
  const statusLabel = ORDER_STATUS_META[order.status]?.label ?? order.status
  const shippingLine =
    order.shipping_amount === 0 ? "مجاني" : formatEGP(order.shipping_amount)
  const addressLine = [order.province, order.city, order.address_detail]
    .filter(Boolean)
    .join(" — ")

  return [
    `مرحباً ${order.customer_name_ar} 🌿`,
    `أنا من مِيرَاد بخصوص طلبك رقم ${order.order_number}.`,
    "",
    "الأصناف:",
    itemsSummary(order) || "—",
    "",
    `المجموع الفرعي: ${formatEGP(order.subtotal)}`,
    order.discount_amount > 0 ? `الخصم: ${formatEGP(order.discount_amount)}` : "",
    `الشحن: ${shippingLine}`,
    `الإجمالي: ${formatEGP(order.total_amount)}`,
    `طريقة الدفع: ${PAYMENT_METHOD_LABELS[order.payment_method]}`,
    `حالة الطلب: ${statusLabel}`,
    "",
    "الشحن إلى:",
    addressLine || "—",
    "",
    "يرجى تأكيد العنوان ورقم الهاتف لبدء التجهيز. شكراً لثقتك بمِيرَاد 🤍",
  ]
    .filter((line) => line !== "")
    .join("\n")
}

export function buildOrderWhatsAppUrl(order: OrderRecord): string {
  const number = toWhatsAppNumber(order.customer_phone)
  const message = encodeURIComponent(buildOrderWhatsAppMessage(order))
  return number ? `https://wa.me/${number}?text=${message}` : `https://wa.me/?text=${message}`
}

/** تاريخ مختصر بالعربية. */
export function formatDateAr(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date)
}

/** تاريخ ووقت بالعربية. */
export function formatDateTimeAr(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

export function formatEGPAr(value: number): string {
  return formatEGP(Number.isFinite(value) ? value : 0)
}
