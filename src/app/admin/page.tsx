"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import {
  getCurrentUser,
  hasPermission,
  listAdmins,
  type SessionUser,
} from "@/lib/auth/auth"
import {
  CUSTOMERS_UPDATED_EVENT,
  ORDERS_UPDATED_EVENT,
  readCustomers,
  readOrders,
  type CustomerProfile,
  type OrderRecord,
} from "@/lib/checkout/orders"
import { computeDashboardStats } from "@/lib/admin/stats"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { getJson } from "@/lib/api/client"
import { useEffectiveCatalog } from "@/lib/catalog/store"
import { rowToFollowup, weeksCompleted, type FollowupRow } from "@/lib/admin/followups"
import { BRANDS } from "@/lib/brand/brand"
import { getItemImages } from "@/lib/catalog/mirad"
import { readShippingSettings } from "@/lib/shipping/egypt"
import { listCoupons } from "@/lib/coupons/coupons"
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  orderStatusClass,
  orderStatusLabel,
} from "@/lib/admin/order-status"
import {
  buildOrderWhatsAppUrl,
  formatDateAr,
  formatEGPAr,
} from "@/lib/admin/order-actions"

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: string
  hint?: string
  tone: "green" | "amber" | "blue" | "rose"
}) {
  const tones: Record<string, string> = {
    green: "border-primary-200 bg-primary-50 text-primary-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    blue: "border-blue-200 bg-blue-50 text-blue-900",
    rose: "border-rose-200 bg-rose-50 text-rose-900",
  }
  return (
    <div className={`rounded-brand border p-4 shadow-sm ${tones[tone]}`}>
      <div className="text-xs font-medium opacity-80">{label}</div>
      <div className="mt-2 text-2xl font-extrabold leading-tight">{value}</div>
      {hint ? <div className="mt-1 text-[11px] opacity-75">{hint}</div> : null}
    </div>
  )
}

export default function AdminDashboardPage() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [customers, setCustomers] = useState<CustomerProfile[]>([])
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"
  const { items, packages } = useEffectiveCatalog()
  const [followupsDue, setFollowupsDue] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const result = await getJson<{ followups?: FollowupRow[] }>(
        `/api/admin/followups?brand=${activeBrand}`,
      )
      if (cancelled) return
      if (!result.ok || !result.data) {
        setFollowupsDue(null)
        return
      }
      const records = (result.data.followups ?? []).map(rowToFollowup)
      setFollowupsDue(
        records.filter((record) => weeksCompleted(record) < 4 || !record.closing_sent).length,
      )
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [activeBrand])

  const activePrograms = useMemo(
    () =>
      packages.filter(
        (item) => item.section === "online-programs" && item.availability !== "hidden",
      ).length,
    [packages],
  )

  const brandReadiness = useMemo(() => {
    const missingImages = items.filter((item) => getItemImages(item).length === 0).length
    const outOfStock = items.filter((item) => item.availability === "out_of_stock").length
    const hidden = items.filter((item) => item.availability === "hidden").length
    const shipping = readShippingSettings()
    const activeCoupons = listCoupons().filter((coupon) => coupon.isActive).length
    return [
      { label: "عناصر بدون صور", value: missingImages, ok: missingImages === 0 },
      { label: "عناصر نفدت", value: outOfStock, ok: outOfStock === 0 },
      { label: "عناصر مخفية", value: hidden, ok: hidden === 0 },
      {
        label: "حد الشحن المجاني",
        value: shipping.freeShippingThreshold === null ? "غير مضبوط" : `${shipping.freeShippingThreshold} ج`,
        ok: shipping.freeShippingThreshold !== null,
      },
      { label: "كوبونات فعالة", value: activeCoupons, ok: activeCoupons > 0 },
      { label: "برامج أونلاين", value: activePrograms, ok: activePrograms > 0 },
    ]
  }, [items, activePrograms])

  useEffect(() => {
    const syncAuth = () => setUser(getCurrentUser())
    setUser(getCurrentUser())

    const sync = () => {
      setOrders(readOrders())
      setCustomers(readCustomers())
    }
    sync()

    window.addEventListener(ORDERS_UPDATED_EVENT, sync)
    window.addEventListener(CUSTOMERS_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    window.addEventListener("mirad:auth-updated", syncAuth)
    return () => {
      window.removeEventListener(ORDERS_UPDATED_EVENT, sync)
      window.removeEventListener(CUSTOMERS_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
      window.removeEventListener("mirad:auth-updated", syncAuth)
    }
  }, [])

  const stats = useMemo(() => {
    const brandOrders = orders.filter((order) => order.brand_id === activeBrand)
    const brandCustomers = customers.filter(
      (customer) => !customer.brand_id || customer.brand_id === activeBrand,
    )
    return computeDashboardStats(brandOrders, brandCustomers)
  }, [orders, customers, activeBrand])
  const recentOrders = useMemo(
    () =>
      [...orders]
        .filter((order) => order.brand_id === activeBrand)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 6),
    [orders, activeBrand],
  )
  const admins = useMemo(() => listAdmins(), [user])
  const pendingAdmins = admins.filter((admin) => !admin.password_set_at).length

  if (!user) {
    return null
  }

  const canViewSales = hasPermission(user, "financial_settings")
  const canManageAdmins = hasPermission(user, "manage_admins")

  const quickLinks = [
    { href: "/admin/orders/", label: "إدارة الطلبات", permission: "view_orders" as const },
    { href: "/admin/followups/", label: "متابعة 4 أسابيع", permission: "view_customers" as const },
    { href: "/admin/customers/", label: "ملفات العملاء", permission: "view_customers" as const },
    { href: "/admin/products/", label: "المنتجات", permission: "manage_catalog" as const },
    { href: "/admin/live-editor/", label: "المحرر المباشر", permission: "manage_live_editor" as const },
    { href: "/admin/admins/", label: "إدارة المشرفات", permission: "manage_admins" as const },
    { href: "/admin/settings/", label: "إعدادات المتجر", permission: "financial_settings" as const },
  ].filter((link) => hasPermission(user, link.permission))

  return (
    <main className="arabic">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">لوحة التحكم</h1>
            <p className="mt-1 text-sm text-gray-600">
              مرحباً، {user.full_name_ar} — ملخص سريع لحالة المتجر اليوم.
            </p>
          </div>
          <div className="rounded-brand border border-primary-200 bg-white px-4 py-2 text-xs text-gray-600">
            <span className="font-bold text-primary-900">
              {user.role === "super_admin" ? "مديرة عامة" : "مشرفة"}
            </span>
            <span className="mx-2">•</span>
            <span className="numeric" dir="ltr">{user.email}</span>
          </div>
        </header>

        {/* إجراءات سريعة */}
        <section className="mb-6 flex flex-wrap gap-2" aria-label="إجراءات سريعة">
          {quickLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-brand border border-primary-200 bg-white px-4 py-2 text-sm font-medium text-primary-800 transition-colors hover:bg-primary-50"
            >
              {link.label}
            </Link>
          ))}
        </section>

        {/* المؤشرات الرئيسية */}
        <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {canViewSales ? (
            <StatCard
              label="إجمالي المبيعات"
              value={formatEGPAr(stats.totalSales)}
              hint={`${stats.saleOrdersCount} طلب — بدون الملغي والمرتجع`}
              tone="green"
            />
          ) : (
            <StatCard
              label="طلبات قيد التنفيذ"
              value={`${stats.activeOrders} طلب`}
              hint="قيد التجهيز أو خرج للشحن"
              tone="blue"
            />
          )}
          <StatCard
            label="الطلبات الجديدة"
            value={`${stats.newOrders} طلب`}
            hint="بانتظار المتابعة والتأكيد"
            tone="amber"
          />
          <StatCard
            label="منتجات تحتاج انتباهاً"
            value={`${stats.lowStock.length} منتج`}
            hint={`${stats.outOfStockCount} نفدت • ${stats.lowStockCount} قاربت على النفاذ`}
            tone="rose"
          />
          <StatCard
            label="الأكثر مبيعاً"
            value={stats.bestSellerName ?? "لا يوجد بعد"}
            hint={
              stats.bestSellers[0]
                ? `${stats.bestSellers[0].quantity} قطعة مباعة`
                : "ستظهر بعد أول طلب"
            }
            tone="blue"
          />
        </section>

        {/* مؤشرات ثانوية */}
        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="card">
            <div className="text-xs text-gray-500">إجمالي الطلبات</div>
            <div className="mt-1 text-xl font-bold text-primary-950">{stats.ordersCount}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">تم التسليم</div>
            <div className="mt-1 text-xl font-bold text-green-700">{stats.deliveredOrders}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">ملفات العملاء</div>
            <div className="mt-1 text-xl font-bold text-primary-950">{stats.customersCount}</div>
          </div>
          {canViewSales ? (
            <div className="card">
              <div className="text-xs text-gray-500">متوسط قيمة الطلب</div>
              <div className="mt-1 text-xl font-bold text-primary-950">
                {formatEGPAr(stats.averageOrderValue)}
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="text-xs text-gray-500">مرتجع / ملغي</div>
              <div className="mt-1 text-xl font-bold text-gray-700">{stats.cancelledOrders}</div>
            </div>
          )}
          <div className="card">
            <div className="text-xs text-gray-500">برامج أونلاين نشطة</div>
            <div className="mt-1 text-xl font-bold text-primary-950">{activePrograms}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">متابعات 4 أسابيع مستحقة</div>
            <div className="mt-1 text-xl font-bold text-primary-950">
              {followupsDue === null ? "—" : followupsDue}
            </div>
          </div>
        </section>

        <section className="card mb-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-bold text-primary-950">
              جاهزية البراند: {BRANDS[activeBrand].nameAr}
            </h2>
            <Link
              href="/admin/settings/"
              className="text-xs font-medium text-primary-700 hover:underline"
            >
              الإعدادات
            </Link>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {brandReadiness.map((entry) => (
              <div
                key={entry.label}
                className={`flex items-center justify-between gap-2 rounded-brand border px-3 py-2 text-xs ${
                  entry.ok
                    ? "border-green-200 bg-green-50 text-green-800"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                <span>{entry.label}</span>
                <strong className="numeric">{entry.value}</strong>
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.35fr_0.65fr]">
          {/* آخر الطلبات */}
          <section className="card overflow-hidden p-0">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h2 className="font-bold text-primary-950">آخر الطلبات</h2>
              <Link href="/admin/orders/" className="text-xs font-medium text-primary-700 hover:underline">
                كل الطلبات ←
              </Link>
            </div>
            {recentOrders.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-gray-500">
                لا توجد طلبات بعد. ستظهر هنا فور إتمام أي طلب من المتجر.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-right text-xs text-gray-600">
                      <th className="px-3 py-2">الطلب</th>
                      <th className="px-3 py-2">العميلة</th>
                      <th className="px-3 py-2">التاريخ</th>
                      <th className="px-3 py-2">الإجمالي</th>
                      <th className="px-3 py-2">الحالة</th>
                      <th className="px-3 py-2">تواصل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.order_number} className="border-b border-gray-50 align-top">
                        <td className="px-3 py-2">
                          <span className="numeric font-bold" dir="ltr">{order.order_number}</span>
                          <div className="text-[11px] text-gray-500">
                            {PAYMENT_METHOD_LABELS[order.payment_method]}
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          {order.customer_name_ar}
                          <div className="numeric text-[11px] text-gray-500" dir="ltr">
                            {order.customer_phone}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600">{formatDateAr(order.created_at)}</td>
                        <td className="px-3 py-2 font-bold">{formatEGPAr(order.total_amount)}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${orderStatusClass(order.status)}`}>
                            {orderStatusLabel(order.status)}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <a
                            href={buildOrderWhatsAppUrl(order)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-teal-700 hover:underline"
                          >
                            واتساب
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* الأكثر مبيعاً + المخزون */}
          <div className="space-y-6">
            <section className="card">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-bold text-primary-950">الأكثر مبيعاً</h2>
                <span className="text-[11px] text-gray-500">أعلى 5 أصناف</span>
              </div>
              {stats.bestSellers.length === 0 ? (
                <p className="py-4 text-sm text-gray-500">لا توجد مبيعات بعد.</p>
              ) : (
                <ol className="space-y-2">
                  {stats.bestSellers.map((item, index) => (
                    <li key={item.name} className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 text-[11px] font-bold text-primary-800">
                          {index + 1}
                        </span>
                        <span className="line-clamp-1 text-gray-700">{item.name}</span>
                      </span>
                      <span className="whitespace-nowrap text-xs text-gray-500">
                        {item.quantity} قطعة
                        {canViewSales ? ` • ${formatEGPAr(item.revenue)}` : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className="card">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-bold text-primary-950">تنبيه المخزون</h2>
                <span className="text-[11px] text-gray-500">
                  {stats.lowStock.length} منتج
                </span>
              </div>
              {stats.lowStock.length === 0 ? (
                <p className="py-4 text-sm text-gray-500">كل الأصناف ضمن مخزون آمن.</p>
              ) : (
                <ul className="space-y-2">
                  {stats.lowStock.slice(0, 6).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-gray-700">{item.name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          item.isOutOfStock
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {item.isOutOfStock ? "نفد" : `متبقي ${item.stock}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {canManageAdmins ? (
              <section className="card">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-bold text-primary-950">حسابات المشرفات</h2>
                  <Link href="/admin/admins/" className="text-[11px] font-medium text-primary-700 hover:underline">
                    إدارة ←
                  </Link>
                </div>
                <p className="text-sm text-gray-600">
                  {admins.length} حساب — {pendingAdmins} بانتظار أول دخول.
                </p>
                <p className="mt-1 text-[11px] leading-6 text-gray-500">
                  الحساب الأساسي: <span className="numeric" dir="ltr">ayatkamal284@gmail.com</span>
                </p>
              </section>
            ) : null}
          </div>
        </div>

        {/* حالة الطلبات */}
        <section className="mt-6 card">
          <h2 className="mb-3 font-bold text-primary-950">توزيع الطلبات حسب الحالة</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {(["pending", "processing", "shipped", "delivered", "cancelled"] as const).map((status) => {
              const count = orders.filter(
                (order) => order.brand_id === activeBrand && order.status === status,
              ).length
              const meta = ORDER_STATUS_META[status]
              return (
                <div key={status} className="rounded-brand border border-gray-100 bg-gray-50 p-3">
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </div>
                  <div className="mt-1 text-xl font-bold text-primary-950">{count}</div>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </main>
  )
}
