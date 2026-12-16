"use client"

import { useEffect, useMemo, useState } from "react"
import {
  getCurrentUser,
  type SessionUser,
} from "@/lib/auth/auth"
import {
  CUSTOMERS_UPDATED_EVENT,
  ORDERS_UPDATED_EVENT,
  getOrdersForCustomer,
  normalizePhone,
  readCustomers,
  readOrders,
  type CustomerProfile,
  type OrderRecord,
} from "@/lib/checkout/orders"
import {
  PAYMENT_METHOD_LABELS,
  orderStatusClass,
  orderStatusLabel,
} from "@/lib/admin/order-status"
import {
  formatDateAr,
  formatEGPAr,
  toWhatsAppNumber,
} from "@/lib/admin/order-actions"
import { buildCustomerSummaries } from "@/lib/admin/stats"
import { useActiveBrand } from "@/lib/brand/use-brand"

export default function AdminCustomersPage() {
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"
  const [user, setUser] = useState<SessionUser | null>(null)
  const [customers, setCustomers] = useState<CustomerProfile[]>([])
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [search, setSearch] = useState("")
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null)

  useEffect(() => {
    const syncAuth = () => setUser(getCurrentUser())
    setUser(getCurrentUser())

    const sync = () => {
      // صفحة البراند النشط فقط: لا تُعرض عميلات أو طلبات البراند الآخر.
      setCustomers(
        readCustomers().filter(
          (customer) =>
            (customer.brand_id === "dreyyoo" ? "dreyyoo" : "mirad") === activeBrand,
        ),
      )
      setOrders(
        readOrders().filter(
          (order) => (order.brand_id === "dreyyoo" ? "dreyyoo" : "mirad") === activeBrand,
        ),
      )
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
  }, [activeBrand])

  const summaries = useMemo(
    () => buildCustomerSummaries(customers, orders),
    [customers, orders],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    const list = [...summaries].sort((a, b) => b.last_order_at.localeCompare(a.last_order_at))
    if (!term) return list
    return list.filter((customer) =>
      [customer.name, customer.phone, customer.email, customer.province, customer.city]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    )
  }, [summaries, search])

  // اختيار أول عميلة تلقائياً عند توفر البيانات
  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedPhone(null)
      return
    }
    const stillVisible = selectedPhone
      ? filtered.some((customer) => normalizePhone(customer.phone) === normalizePhone(selectedPhone))
      : false
    if (!stillVisible) {
      setSelectedPhone(filtered[0].phone)
    }
  }, [filtered, selectedPhone])

  const selected = useMemo(() => {
    if (!selectedPhone) return null
    return (
      summaries.find(
        (customer) => normalizePhone(customer.phone) === normalizePhone(selectedPhone),
      ) ?? null
    )
  }, [summaries, selectedPhone])

  const selectedOrders = useMemo(
    () => (selected ? getOrdersForCustomer(selected.phone) : []),
    [selected, orders],
  )

  const totals = useMemo(() => {
    const repeat = summaries.filter((customer) => customer.orders_count > 1).length
    const spent = summaries.reduce((sum, customer) => sum + customer.total_spent, 0)
    return {
      count: summaries.length,
      repeat,
      spent,
      average: summaries.length > 0 ? spent / summaries.length : 0,
    }
  }, [summaries])

  if (!user) return null

  return (
    <main className="arabic">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-primary-950">إدارة العملاء</h1>
          <p className="mt-1 text-sm text-gray-600">
            سجل بيانات العميلات، تفاصيل التواصل، سجل المشتريات، وتكرار الطلبات.
          </p>
        </header>

        <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="card">
            <div className="text-xs text-gray-500">إجمالي العميلات</div>
            <div className="mt-1 text-xl font-bold text-primary-950">{totals.count}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">عميلات متكررات</div>
            <div className="mt-1 text-xl font-bold text-primary-700">{totals.repeat}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">إجمالي الإنفاق</div>
            <div className="mt-1 text-xl font-bold text-primary-950">{formatEGPAr(totals.spent)}</div>
          </div>
          <div className="card">
            <div className="text-xs text-gray-500">متوسط إنفاق العميلة</div>
            <div className="mt-1 text-xl font-bold text-primary-950">{formatEGPAr(totals.average)}</div>
          </div>
        </section>

        <section className="card mb-5">
          <label htmlFor="customer-search" className="mb-1 block text-xs font-medium text-gray-600">
            بحث بالاسم أو رقم الهاتف أو البريد أو المحافظة
          </label>
          <input
            id="customer-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="input-field"
            placeholder="مثال: أميرة أو 01012345678 أو القاهرة"
          />
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          {/* قائمة العميلات */}
          <section className="overflow-hidden rounded-brand border border-primary-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h2 className="font-bold text-primary-950">قائمة العميلات</h2>
              <span className="text-xs text-gray-500">{filtered.length} عميلة</span>
            </div>

            {filtered.length === 0 ? (
              <div className="px-4 py-14 text-center">
                <p className="text-lg font-bold text-primary-900">لا توجد عميلات بعد</p>
                <p className="mt-2 text-sm text-gray-500">
                  يُنشأ ملف العميلة تلقائياً عند إتمام أول طلب من المتجر.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-primary-100 bg-primary-50/60 text-right text-xs text-primary-900">
                      <th className="px-3 py-3">العميلة</th>
                      <th className="px-3 py-3">التواصل</th>
                      <th className="px-3 py-3">المحافظة</th>
                      <th className="px-3 py-3">الطلبات</th>
                      <th className="px-3 py-3">الإنفاق</th>
                      <th className="px-3 py-3">آخر طلب</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((customer) => {
                      const isSelected =
                        selected &&
                        normalizePhone(selected.phone) === normalizePhone(customer.phone)
                      return (
                        <tr
                          key={customer.id || customer.phone}
                          onClick={() => setSelectedPhone(customer.phone)}
                          className={`cursor-pointer border-b border-gray-100 align-top transition-colors ${
                            isSelected ? "bg-primary-50" : "hover:bg-gray-50"
                          }`}
                        >
                          <td className="px-3 py-3">
                            <div className="font-medium text-gray-900">{customer.name}</div>
                            {customer.orders_count > 1 ? (
                              <span className="mt-1 inline-block rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-bold text-accent-800">
                                عميلة متكررة
                              </span>
                            ) : null}
                          </td>
                          <td className="px-3 py-3">
                            <a
                              href={`https://wa.me/${toWhatsAppNumber(customer.phone)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(event) => event.stopPropagation()}
                              className="numeric text-xs text-teal-700 hover:underline"
                              dir="ltr"
                            >
                              {customer.phone}
                            </a>
                            {customer.email ? (
                              <div className="numeric text-[11px] text-gray-500" dir="ltr">
                                {customer.email}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-3 py-3 text-xs text-gray-700">
                            {customer.province || "—"}
                            <div className="text-[11px] text-gray-500">{customer.city || ""}</div>
                          </td>
                          <td className="px-3 py-3">
                            <span className="font-bold text-primary-900">{customer.orders_count}</span>
                          </td>
                          <td className="px-3 py-3 font-bold text-primary-950">
                            {formatEGPAr(customer.total_spent)}
                          </td>
                          <td className="px-3 py-3 text-xs text-gray-600">
                            {formatDateAr(customer.last_order_at)}
                            <div className="mt-1">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  setSelectedPhone(customer.phone)
                                }}
                                className="text-[11px] font-medium text-primary-700 hover:underline"
                              >
                                تفاصيل
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* ملف العميلة */}
          <section className="card">
            {!selected ? (
              <p className="py-10 text-center text-sm text-gray-500">
                اختاري عميلة من القائمة لعرض ملفها وسجل مشترياتها.
              </p>
            ) : (
              <CustomerDetails
                customer={selected}
                orders={selectedOrders}
                orderNumbersFromProfile={selected.order_numbers}
              />
            )}
          </section>
        </div>
      </div>
    </main>
  )
}

function CustomerDetails({
  customer,
  orders,
  orderNumbersFromProfile,
}: {
  customer: CustomerProfile
  orders: OrderRecord[]
  orderNumbersFromProfile: string[]
}) {
  const address = [customer.province, customer.city, customer.address_detail]
    .filter(Boolean)
    .join(" — ")

  const first = new Date(customer.first_order_at).getTime()
  const last = new Date(customer.last_order_at).getTime()
  const average = customer.orders_count > 0 ? customer.total_spent / customer.orders_count : 0
  let frequencyLine: string | null = null
  if (customer.orders_count > 1 && Number.isFinite(first) && Number.isFinite(last) && last > first) {
    const days = Math.max(1, Math.round((last - first) / (1000 * 60 * 60 * 24)))
    const gap = Math.round(days / (customer.orders_count - 1))
    frequencyLine = `متوسط الفترة بين الطلبات: ${gap} يوم`
  }

  const waNumber = toWhatsAppNumber(customer.phone)
  const waMessage = encodeURIComponent(
    `مرحباً ${customer.name}\nأنا من مِيرَاد. نتواصل معك بخصوص طلباتك:\n${orderNumbersFromProfile
      .slice(0, 5)
      .join("\n")}\nكيف يمكننا مساعدتك؟`,
  )

  const history =
    orders.length > 0
      ? orders
      : orderNumbersFromProfile.map((number) => ({ order_number: number } as OrderRecord))

  return (
    <div>
      <div className="mb-4 border-b border-gray-100 pb-3">
        <h2 className="text-lg font-bold text-primary-950">{customer.name}</h2>
        <p className="text-xs text-gray-500">
          ملف العميلة — {customer.orders_count > 1 ? "عميلة متكررة" : "عميلة جديدة"}
        </p>
      </div>

      <div className="space-y-1 text-sm text-gray-700">
        <p>
          <span className="font-medium text-gray-500">الهاتف: </span>
          <a
            href={`https://wa.me/${waNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="numeric text-teal-700 hover:underline"
            dir="ltr"
          >
            {customer.phone}
          </a>
        </p>
        <p>
          <span className="font-medium text-gray-500">البريد: </span>
          <span className="numeric" dir="ltr">{customer.email || "—"}</span>
        </p>
        <p>
          <span className="font-medium text-gray-500">العنوان: </span>
          {address || "—"}
        </p>
        <p>
          <span className="font-medium text-gray-500">أول طلب: </span>
          {formatDateAr(customer.first_order_at)}
          <span className="mx-2">•</span>
          <span className="font-medium text-gray-500">آخر طلب: </span>
          {formatDateAr(customer.last_order_at)}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-brand bg-primary-50 p-2">
          <div className="text-[11px] text-primary-700">الطلبات</div>
          <div className="text-lg font-bold text-primary-950">{customer.orders_count}</div>
        </div>
        <div className="rounded-brand bg-primary-50 p-2">
          <div className="text-[11px] text-primary-700">الإنفاق</div>
          <div className="text-sm font-bold text-primary-950">{formatEGPAr(customer.total_spent)}</div>
        </div>
        <div className="rounded-brand bg-primary-50 p-2">
          <div className="text-[11px] text-primary-700">متوسط الطلب</div>
          <div className="text-sm font-bold text-primary-950">{formatEGPAr(average)}</div>
        </div>
      </div>

      {frequencyLine ? (
        <p className="mt-2 rounded-brand bg-accent-50 px-3 py-2 text-[11px] text-accent-900">
          {frequencyLine}
        </p>
      ) : null}

      <a
        href={`https://wa.me/${waNumber}?text=${waMessage}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 block w-full rounded-brand bg-teal-600 py-2 text-center text-xs font-bold text-white transition-colors hover:bg-teal-700"
      >
        مراسلة العميلة على واتساب
      </a>

      <div className="mt-5">
        <h3 className="mb-2 text-sm font-bold text-primary-950">سجل المشتريات</h3>
        {history.length === 0 ? (
          <p className="text-xs text-gray-500">لا يوجد سجل مشتريات بعد.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-gray-50 text-right text-gray-600">
                  <th className="px-2 py-2">الطلب</th>
                  <th className="px-2 py-2">التاريخ</th>
                  <th className="px-2 py-2">الإجمالي</th>
                  <th className="px-2 py-2">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {history.map((order) => {
                  const hasDetails = Boolean(order.created_at)
                  return (
                    <tr key={order.order_number} className="border-b border-gray-100">
                      <td className="numeric px-2 py-2 font-medium text-primary-900" dir="ltr">
                        {order.order_number}
                      </td>
                      <td className="px-2 py-2 text-gray-600">
                        {hasDetails ? formatDateAr(order.created_at) : "—"}
                      </td>
                      <td className="px-2 py-2 font-bold text-gray-800">
                        {hasDetails ? formatEGPAr(order.total_amount) : "—"}
                      </td>
                      <td className="px-2 py-2">
                        {hasDetails ? (
                          <>
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 text-[10px] ${orderStatusClass(order.status)}`}
                            >
                              {orderStatusLabel(order.status)}
                            </span>
                            <div className="mt-1 text-[10px] text-gray-500">
                              {PAYMENT_METHOD_LABELS[order.payment_method]}
                            </div>
                          </>
                        ) : (
                          <span className="text-[10px] text-gray-400">بيانات الطلب غير متاحة</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
