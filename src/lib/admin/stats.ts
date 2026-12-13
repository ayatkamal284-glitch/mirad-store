/**
 * مؤشرات لوحة التحكم — تُحسب من الطلبات المحلية وملفات العميلات والكتالوج.
 */

import {
  miradItems,
  getItemStock,
  type MiradItem,
} from "@/lib/catalog/mirad"
import { normalizePhone } from "@/lib/checkout/orders"
import type { OrderRecord, CustomerProfile } from "@/lib/checkout/orders"

export type LowStockEntry = {
  id: number
  name: string
  type: "product" | "package"
  stock: number
  variants: number
  isOutOfStock: boolean
}

export type BestSellerEntry = {
  name: string
  quantity: number
  revenue: number
  lines: number
}

export type DashboardStats = {
  totalSales: number
  ordersCount: number
  saleOrdersCount: number
  newOrders: number
  activeOrders: number
  deliveredOrders: number
  cancelledOrders: number
  customersCount: number
  averageOrderValue: number
  lowStock: LowStockEntry[]
  lowStockCount: number
  outOfStockCount: number
  bestSellers: BestSellerEntry[]
  bestSellerName: string | null
}

/** الطلبات التي تُحسب ضمن المبيعات (كل شيء عدا الملغي/المرتجع). */
export function isSaleOrder(order: OrderRecord): boolean {
  return order.status !== "cancelled"
}

function stockOf(item: MiradItem): number {
  return getItemStock(item)
}

/** منتجات نفدت أو أوشكت على النفاذ — عتبة «قريب من النفاذ» = 10 وحدات. */
export function getLowStockItems(threshold = 10): LowStockEntry[] {
  return miradItems
    .map((item) => {
      const stock = stockOf(item)
      return {
        id: item.id,
        name: item.name,
        type: item.type,
        stock,
        variants: item.variants.length,
        isOutOfStock: stock <= 0 || item.availability === "out_of_stock",
      }
    })
    .filter((item) => item.isOutOfStock || item.stock <= threshold)
    .sort((a, b) => Number(b.isOutOfStock) - Number(a.isOutOfStock) || a.stock - b.stock)
}

export function computeDashboardStats(
  orders: OrderRecord[],
  customers: CustomerProfile[],
): DashboardStats {
  const saleOrders = orders.filter(isSaleOrder)
  const totalSales = saleOrders.reduce(
    (sum, order) => sum + (Number.isFinite(order.total_amount) ? order.total_amount : 0),
    0,
  )
  const newOrders = orders.filter((order) => order.status === "pending").length
  const activeOrders = orders.filter(
    (order) => order.status === "processing" || order.status === "shipped",
  ).length
  const deliveredOrders = orders.filter((order) => order.status === "delivered").length
  const cancelledOrders = orders.filter((order) => order.status === "cancelled").length
  const averageOrderValue = saleOrders.length > 0 ? totalSales / saleOrders.length : 0

  const lowStock = getLowStockItems()
  const outOfStockCount = lowStock.filter((item) => item.isOutOfStock).length
  const lowStockCount = lowStock.length - outOfStockCount

  const map = new Map<string, BestSellerEntry>()
  for (const order of saleOrders) {
    for (const item of order.items ?? []) {
      const key = item.name || "منتج"
      const quantity = Number.isFinite(item.quantity) ? item.quantity : 0
      const revenue =
        Number.isFinite(item.lineTotal) && item.lineTotal > 0
          ? item.lineTotal
          : (item.unitPrice ?? 0) * quantity
      const current = map.get(key) ?? { name: key, quantity: 0, revenue: 0, lines: 0 }
      current.quantity += quantity
      current.revenue += revenue
      current.lines += 1
      map.set(key, current)
    }
  }
  const bestSellers = Array.from(map.values())
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 5)

  return {
    totalSales,
    ordersCount: orders.length,
    saleOrdersCount: saleOrders.length,
    newOrders,
    activeOrders,
    deliveredOrders,
    cancelledOrders,
    customersCount: customers.length,
    averageOrderValue,
    lowStock,
    lowStockCount,
    outOfStockCount,
    bestSellers,
    bestSellerName: bestSellers[0]?.name ?? null,
  }
}

/**
 * يُحدّث ملخصات العميلات من الطلبات الحقيقية كي تبقى الأرقام متسقة
 * بعد تغيير حالات الطلب (مثل الإلغاء أو الإرجاع).
 * تُستبعد الطلبات الملغاة/المرتجعة من الإنفاق وتكرار الطلبات.
 */
export function buildCustomerSummaries(
  customers: CustomerProfile[],
  orders: OrderRecord[],
): CustomerProfile[] {
  if (orders.length === 0) return customers

  return customers.map((customer) => {
    const phone = normalizePhone(customer.phone)
    const related = phone
      ? orders.filter((order) => normalizePhone(order.customer_phone) === phone)
      : []
    if (related.length === 0) return customer

    const saleOrders = related.filter(isSaleOrder)
    const dates = related
      .map((order) => order.created_at)
      .filter(Boolean)
      .sort()
    const totalSpent = saleOrders.reduce((sum, order) => sum + order.total_amount, 0)

    return {
      ...customer,
      orders_count: saleOrders.length,
      total_spent: totalSpent,
      first_order_at: dates[0] ?? customer.first_order_at,
      last_order_at: dates[dates.length - 1] ?? customer.last_order_at,
      order_numbers: [...related]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((order) => order.order_number),
    }
  })
}
