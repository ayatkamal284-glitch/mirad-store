import { hasPermission } from "../../../lib/auth/auth"
import { useEffect, useState } from "react"

// Demo customer data with purchase history
const demoCustomers = [
  {
    id: 1,
    name_ar: "عميلة تجريبية",
    email: "customer@mirad.sa",
    phone: "01107125799",
    registered_at: "2026-11-01",
    order_count: 3,
    total_spent: 180,
    last_order: "2026-12-10",
    orders: [
      { id: 1, date: "2026-12-10", total: 105, status: "delivered" },
      { id: 2, date: "2026-12-05", total: 65, status: "shipped" },
      { id: 3, date: "2026-11-28", total: 45, status: "delivered" },
    ],
  },
  {
    id: 2,
    name_ar: "عميلة ثانية",
    email: "customer2@mirad.sa",
    phone: "01112345678",
    registered_at: "2026-11-10",
    order_count: 1,
    total_spent: 135,
    last_order: "2026-12-08",
    orders: [
      { id: 2, date: "2026-12-08", total: 90, status: "processing" },
    ],
  },
  {
    id: 3,
    name_ar: "عميلة ثالثة",
    email: "customer3@mirad.sa",
    phone: "01198765432",
    registered_at: "2026-11-15",
    order_count: 1,
    total_spent: 65,
    last_order: "2026-12-05",
    orders: [
      { id: 3, date: "2026-12-05", total: 65, status: "delivered" },
    ],
  },
  {
    id: 4,
    name_ar: "عميلة رابعة",
    email: "customer4@mirad.sa",
    phone: "01155555555",
    registered_at: "2026-11-20",
    order_count: 2,
    total_spent: 145,
    last_order: "2026-11-30",
    orders: [
      { id: 4, date: "2026-11-30", total: 80, status: "delivered" },
      { id: 5, date: "2026-11-25", total: 43, status: "returned" },
    ],
  },
]

export default function AdminCustomersPage() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  // Check auth
  useEffect(() => {
    const currentUser = getCurrentUser()
    setUser(currentUser)

    if (!currentUser) {
      // No user — handled by AuthGuard
    }
  }, [])

  if (!user) {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
        <p className="text-xl text-gray-600">
          يرجى تسجيل الدخول للوصول إلى صفحة العملاء
        </p>
        <a href="/admin/login" className="mt-4 text-primary-600 hover-underline arabic">
          تسجيل الدخول
        </a>
      </div>
    )
  }

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-6 arabic">
          <h1 className="text-2xl font-bold arabic">
            إدارة العملاء
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            عرض سجل العملاء وتفاصيل مشترياتهن
          </p>
        </header>

        <section className="arabic">
          <h2 className="text-xl font-bold mb-4 arabic">
            قائمة العملاء
          </h2>

          <table className="w-full arabic border rounded-lg overflow-hidden">
            <thead>
              <tr className="border-b bg-gray-100">
                <th className="p-3 arabic">اسم العميلة</th>
                <th className="p-3 arabic">البريد الإلكتروني</th>
                <th className="p-3 arabic">رقم الهاتف</th>
                <th className="p-3 arabic">تاريخ التسجيل</th>
                <th className="p-3 arabic">عدد الطلبات</th>
                <th className="p-3 arabic">إجمالي الإنفاق</th>
                <th className="p-3 arabic">آخر طلب</th>
                <th className="p-3 arabic">الإجراءات</th>
              </tr>
            </thead>
              <tbody>
                {demoCustomers.map((customer) => (
                  <tr key={customer.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 arabic font-medium">{customer.name_ar}</td>
                    <td className="p-3 arabic">{customer.email}</td>
                    <td className="p-3 arabic">{customer.phone}</td>
                    <td className="p-3 arabic">
                      {customer.registered_at}
                    </td>
                    <td className="p-3 arabic">{customer.order_count} طلب</td>
                    <td className="p-3 arabic font-bold">
                      {customer.total_spent} ر.س
                    </td>
                    <td className="p-3 arabic">
                      {customer.last_order}
                    </td>
                    <td className="p-3 arabic">
                      <a
                        href="#"
                        className="text-sm text-primary-600 hover-underline"
                        aria-label="View customer details"
                      >
                        تفاصيل
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </table>
        </section>

        <section className="mt-8 arabic">
          <h2 className="text-xl font-bold mb-4 arabic">
            تفاصيل العميلة
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-3 arabic">إحصائيات الشراء</h3>
              <p className="text-gray-600">
                إجمالي الطلبات: {demoCustomers[0]?.order_count || 0} طلب
              </p>
              <p className="text-gray-600">
                إجمالي الإنفاق: {demoCustomers[0]?.total_spent || 0} ر.س
              </p>
              <p className="text-gray-600">
                آخر طلب: {demoCustomers[0]?.last_order || "لا توجد طلبات"}
              </p>
            </div>

            <div>
              <h3 className="font-bold mb-3 arabic">سجل المشتريات</h3>
              <table className="w-full arabic border rounded-lg overflow-hidden">
                <thead>
                  <tr className="border-b bg-gray-100">
                    <th className="p-3 arabic">رقم الطلب</th>
                    <th className="p-3 arabic">التاريخ</th>
                    <th className="p-3 arabic">الإجمالي</th>
                    <th className="p-3 arabic">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {demoCustomers[0]?.orders.map((order) => (
                    <tr key={order.id} className="border-b">
                      <td className="p-3 arabic font-medium">
                        {`ORDER-${order.id}`}
                      </td>
                      <td className="p-3 arabic">{order.date}</td>
                      <td className="p-3 arabic font-bold">
                        {order.total} ر.س
                      </td>
                      <td className="p-3 arabic">
                        <span
          className={`inline-block px-2 py-1 text-xs rounded ${order.status === "delivered" ? "bg-green-100 text-green-800" : order.status === "processing" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-800`}>
        {order.status}
      </span>
                    </td>
                  ))}
                </tbody>
              </table>
            </table>
          </div>
        </section>
      </div>
    </main>
  )
}