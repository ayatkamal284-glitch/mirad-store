"use client";
import { hasPermission, getUserPermissions } from "../../lib/auth/auth"
import { useEffect, useState } from "react"

// Demo order data — would come from DB in production
const demoOrders = [
  {
    id: 1,
    status: "new" as const,
    customer_name_ar: "عميلة تجريبية",
    customer_phone: "01107125799",
    items: [
      { name_ar: "باكدغة الحنا الكبيرة", price: 45, quantity: 1 },
    ],
    subtotal: 45,
    discount: 0,
    shipping: 15,
    total: 60,
    created_at: "2026-12-10",
  },
  {
    id: 2,
    status: "processing" as const,
    customer_name_ar: "عميلة ثانية",
    customer_phone: "01112345678",
    items: [
      { name_ar: "باكدغة الدلال", price: 45, quantity: 2 },
      { name_ar: "باكدغة نينو", price: 35, quantity: 1 },
    ],
    subtotal: 125,
    discount: 10,
    shipping: 20,
    total: 135,
    created_at: "2026-12-08",
  },
  {
    id: 3,
    status: "shipped" as const,
    customer_name_ar: "عميلة ثالثة",
    customer_phone: "01198765432",
    items: [
      { name_ar: "باكدغة الفخامة", price: 65, quantity: 1 },
    ],
    subtotal: 65,
    discount: 0,
    shipping: 0, // free shipping
    total: 65,
    created_at: "2026-12-05",
  },
  {
    id: 4,
    status: "delivered" as const,
    customer_name_ar: "عميلة رابعة",
    customer_phone: "01155555555",
    items: [
      { name_ar: "باكدغة الملكة", price: 85, quantity: 1 },
    ],
    subtotal: 85,
    discount: 5,
    shipping: 0, // free shipping
    total: 80,
    created_at: "2026-11-30",
  },
  {
    id: 5,
    status: "returned" as const,
    customer_name_ar: "عميلة خامسة",
    customer_phone: "01111111111",
    items: [
      { name_ar: "باكدغة الحنا الصغيرة", price: 25, quantity: 1 },
    ],
    subtotal: 25,
    discount: 0,
    shipping: 18,
    total: 43,
    created_at: "2026-11-25",
  },
]

// Demo customer data
const demoCustomers = [
  {
    id: 1,
    name_ar: "عميلة تجريبية",
    email: "customer@mirad.sa",
    phone: "01107125799",
    registered_at: "2026-11-01",
    order_count: 3,
    total_spent: 180,
  },
  {
    id: 2,
    name_ar: "عميلة ثانية",
    email: "customer2@mirad.sa",
    phone: "01112345678",
    registered_at: "2026-11-10",
    order_count: 1,
    total_spent: 135,
  },
  {
    id: 3,
    name_ar: "عميلة ثالثة",
    email: "customer3@mirad.sa",
    phone: "01198765432",
    registered_at: "2026-11-15",
    order_count: 1,
    total_spent: 65,
  },
]

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  // Check auth on component mount
  useEffect(() => {
    const checkAuth = () => {
      const currentUser = getCurrentUser()
      setUser(currentUser)

      if (!currentUser) {
        // No user logged in — could redirect to login
        // setTimeout(() => {}, 0)
      }
    }

    checkAuth()
  }, [])

  // If no user, show login prompt
  if (!user) {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
        <p className="text-xl text-gray-600">
          يرجى تسجيل الدخول للوصول إلى لوحة التحكم
        </p>
        <a
          href="/admin/login"
          className="mt-4 text-primary-600 hover-underline arabic"
        >
          تسجيل الدخول
        </a>
      </div>
    )
  }

  // Calculate dashboard stats
  const stats = {
    totalSales: demoOrders.reduce((sum, order) => sum + order.total, 0),
    newOrders: demoOrders.filter((o) => o.status === "new").length,
    lowStockItems: 12, // placeholder — would calculate from DB
    bestSelling: "باكدغة الحنا الكبيرة", // placeholder — would calculate from DB
  }

  const userPermissions = getUserPermissions(user.role)

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center justify-between arabic">
            <div>
              <h1 className="text-2xl font-bold arabic">
                لوحة التحكم
              </h1>
              <p className="text-sm text-gray-500">
                مرحباً، {user.full_name_ar || user.email}
              </p>
            </div>

            {/* User profile / logout */}
            <div className="flex items-center gap-4">
              {/* Permission badges for demo */}
              {userPermissions.includes(view_dashboard) && (
                <span className="text-xs text-green-600">
                  لديك صلاحية: {userPermissions.join(", ")}
                </span>
              )}
              <button
                onClick={logoutUser}
                className="text-sm text-red-600 hover-underline">
                تسجيل الخروج
              </button>
            </div>
          </div>
        </header>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="arabic p-4 border rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors">
            <div className="text-3xl font-bold text-blue-600">{stats.totalSales} ر.س</div>
            <div className="text-sm text-gray-500 mt-1 arabic">
              إجمالي المبيعات
            </div>
          </div>

          <div className="arabic p-4 border rounded-lg bg-green-50 hover:bg-green-100 transition-colors">
            <div className="text-3xl font-bold text-green-600">{stats.newOrders} طلب</div>
            <div className="text-sm text-gray-500 mt-1 arabic">
              طلبات جديدة
            </div>
          </div>

          <div className="arabic p-4 border rounded-lg bg-yellow-50 hover:bg-yellow-100 transition-colors">
            <div className="text-3xl font-bold text-yellow-600">{stats.lowStockItems} منتج</div>
            <div className="text-sm text-gray-500 mt-1 arabic">
             Products منخفضة المخزون
            </div>
          </div>

          <div className="arabic p-4 border rounded-lg bg-purple-50 hover:bg-purple-100 transition-colors">
            <div className="text-3xl font-bold text-purple-600">{stats.bestSelling}</div>
            <div className="text-sm text-gray-500 mt-1 arabic">
              الأكثر مبيعاً
            </div>
          </div>
        </div>

        {/* Quick Action Cards or Orders Table */}
        <section className="arabic">
          <h2 className="text-xl font-bold mb-4 arabic">
            آخر الطلبات
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full arabic border rounded-lg overflow-hidden">
              <thead>
                <tr className="border-b bg-gray-100">
                  <th className="p-3 arabic">رقم الطلب</th>
                  <th className="p-3 arabic">العميلة</th>
                  <th className="p-3 arabic">المحافظة</th>
                  <th className="p-3 arabic">الإجمالي</th>
                  <th className="p-3 arabic">الحالة</th>
                  <th className="p-3 arabic">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {demoOrders.map((order) => (
                  <tr key={order.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 arabic font-medium">{`ORDER-${order.id}`}</td>
                    <td className="p-3 arabic">{order.customer_name_ar}</td>
                    <td className="p-3 arabic">الرياض</td>
                    <td className="p-3 arabic font-bold">{order.total} ر.س</td>
                    <td className="p-3 arabic">
                      <span
        className={`inline-block px-2 py-1 text-xs rounded ${order.status === "new" ? "bg-yellow-100 text-yellow-800" : order.status === "processing" ? "bg-blue-100 text-blue-800" : order.status === "shipped" ? "bg-purple-100 text-purple-800" : order.status === "delivered" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800`}`
      }}>
        {order.status}
      </span>
                    </td>
                    <td className="p-3 arabic">
                      <button
        className="text-sm text-primary-600 hover-underline"
        aria-label="View order details"
      >
        تفاصيل
      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  )
}