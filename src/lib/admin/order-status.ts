/**
 * حالات الطلب المعتمدة في لوحة التحكم — مصدر واحد للتسميات والألوان.
 * المراحل المطلوبة: جديد، قيد التجهيز، خرج للشحن، تم التسليم، مرتجع/ملغي.
 */

import type { PaymentMethod, OrderStatus, PaymentStatus } from "@/lib/checkout/orders"

export type OrderStatusMeta = {
  label: string
  /** صفوف Tailwind لشارة الحالة */
  badgeClass: string
  /** لون النقطة/الحدود عند الحاجة */
  dotClass: string
  description: string
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending: {
    label: "جديد",
    badgeClass: "bg-yellow-100 text-yellow-900 border-yellow-200",
    dotClass: "bg-yellow-500",
    description: "طلب جديد بانتظار المتابعة والتأكيد.",
  },
  confirmed: {
    label: "مؤكد",
    badgeClass: "bg-teal-100 text-teal-900 border-teal-200",
    dotClass: "bg-teal-500",
    description: "تم التواصل مع العميلة وتأكيد الطلب.",
  },
  processing: {
    label: "قيد التجهيز",
    badgeClass: "bg-blue-100 text-blue-900 border-blue-200",
    dotClass: "bg-blue-500",
    description: "جارٍ تجهيز المنتجات وتغليف الطلب.",
  },
  shipped: {
    label: "خرج للشحن",
    badgeClass: "bg-purple-100 text-purple-900 border-purple-200",
    dotClass: "bg-purple-500",
    description: "تم تسليم الطلب لشركة الشحن.",
  },
  delivered: {
    label: "تم التسليم",
    badgeClass: "bg-green-100 text-green-900 border-green-200",
    dotClass: "bg-green-500",
    description: "تم تسليم الطلب للعميلة بنجاح.",
  },
  cancelled: {
    label: "مرتجع/ملغي",
    badgeClass: "bg-gray-200 text-gray-800 border-gray-300",
    dotClass: "bg-gray-500",
    description: "تم إلغاء الطلب أو إرجاعه.",
  },
}

/** الترتيب الذي يظهر في قائمة التحديث. */
export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]

/**
 * الانتقالات المسموحة لدورة الطلب: تمنع القفزات غير المنطقية،
 * وتكرار الحالة نفسها، وتغيير طلب مسلَّم أو ملغي بعد إغلاقه.
 * (المسلَّم يمكن إرجاعه/إلغاؤه فقط لتسجيل المرتجع.)
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: ["cancelled"],
  cancelled: [],
}

/** هل الانتقال من حالة إلى أخرى مسموح؟ (الحالة نفسها ليست انتقالاً) */
export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false
  return (ORDER_STATUS_TRANSITIONS[from] ?? []).includes(to)
}

export function orderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_META[status]?.label ?? status
}

export function orderStatusClass(status: OrderStatus): string {
  return ORDER_STATUS_META[status]?.badgeClass ?? "bg-gray-100 text-gray-800 border-gray-200"
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash_on_delivery: "الدفع عند الاستلام",
  wallet: "محفظة إلكترونية",
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "بانتظار الدفع",
  paid: "مدفوع",
  failed: "فشل الدفع",
  refunded: "مسترجع",
}

export const PAYMENT_STATUS_CLASSES: Record<PaymentStatus, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  paid: "bg-green-50 text-green-800 border-green-200",
  failed: "bg-red-50 text-red-800 border-red-200",
  refunded: "bg-gray-100 text-gray-700 border-gray-200",
}
