/**
 * تصنيف الطلبات حسب طبيعتها التشغيلية:
 * - online: برامج أونلاين فقط (متابعة أونلاين + Google Form / InBody).
 * - shipping: عناصر مادية فقط (تجهيز وتغليف وشحن للمحافظات).
 * - mixed: يجمع بين برنامج أونلاين وعنصر مادي.
 */

import type { OrderRecord } from "@/lib/checkout/orders"

export type OrderChannel = "online" | "shipping" | "mixed"

type LineLike = { section?: string; sku?: string; name?: string }

/** هل السطر برنامج أونلاين؟ (القسم، أو SKU البرامج المعتمد كاحتياط). */
export function isOnlineProgramLine(line: LineLike): boolean {
  if (line.section === "online-programs") return true
  if (/^DREYYOO-PROGRAM/i.test(line.sku ?? "")) return true
  return false
}

export function classifyOrder(order: Pick<OrderRecord, "items">): OrderChannel {
  const lines = order.items ?? []
  const online = lines.filter(isOnlineProgramLine).length
  if (online === 0) return "shipping"
  if (online === lines.length) return "online"
  return "mixed"
}

export const ORDER_CHANNEL_META: Record<
  OrderChannel,
  { label: string; className: string; hint: string }
> = {
  online: {
    label: "برنامج أونلاين",
    className: "border-purple-200 bg-purple-50 text-purple-800",
    hint: "متابعة أونلاين: أرسلي Google Form وطلبي صورة InBody.",
  },
  shipping: {
    label: "شحن منتجات",
    className: "border-primary-200 bg-primary-50 text-primary-800",
    hint: "تجهيز وتغليف وشحن للمحافظة.",
  },
  mixed: {
    label: "طلب مختلط",
    className: "border-amber-200 bg-amber-50 text-amber-900",
    hint: "برنامج أونلاين + عنصر مادي: تابعي الشحن وأرسلي Google Form / InBody.",
  },
}
