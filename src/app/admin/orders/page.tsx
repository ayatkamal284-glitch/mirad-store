import { hasPermission } from "../../../lib/auth/auth"
import { useEffect, useState } from "react"

// Demo order data with full details
const demoOrders = [
  {
    id: 1,
    status: "new" as const,
    customer_name_ar: "عميلة تجريبية",
    customer_name_en: "Trial Customer",
    customer_phone: "01107125799",
    customer_email: "customer@mirad.sa",
    province: "الرياض",
    city: "الرياض",
    address_detail: "شارع الملك فهد، الدور الثاني",
    postal_code: "11564",
    items: [
      { name_ar: "باكدغة الحنا الكبيرة", name_en: "Large Henna Packet", price: 45, quantity: 1, weight: 0.25 },
      { name_ar: "باكدغة الدلال", name_en: "Dalal Packet", price: 45, quantity: 1, weight: 0.15 },
    ],
    subtotal: 90,
    discount: 10,
    shipping: 15,
    total: 105,
    currency: "ج",
    created_at: "2026-12-10T14:30:00Z",
    notes_ar: "طلبية هدية",
  },
  {
    id: 2,
    status: "processing" as const,
    customer_name_ar: "عميلة ثانية",
    customer_name_en: "Second Customer",
    customer_phone: "01112345678",
    customer_email: "customer2@mirad.sa",
    province: "جدة",
    city: "جدة",
    address_detail: "حيfertigt، شارع التحلية",
    postal_code: "22233",
    items: [
      { name_ar: "باكدغة النينو", name_en: "Nino Packet", price: 35, quantity: 2, weight: 0.1 },
    ],
    subtotal: 70,
    discount: 0,
    shipping: 20,
    total: 90,
    currency: "ج",
    created_at: "2026-12-08T09:15:00Z",
    notes_ar: "",
  },
  {
    id: 3,
    status: "shipped" as const,
    customer_name_ar: "عميلة ثالثة",
    customer_phone: "01198765432",
    customer_email: "customer3@mirad.sa",
    province: "مكة المكرمة",
    city: "مكة المكرمة",
    address_detail: "الnear the Grand Mosque",
    postal_code: "24512",
    items: [
      { name_ar: "باكدغة الفخامة", name_en: "Fakhama Packet", price: 65, quantity: 1, weight: 0.25, free_shipping: true },
    ],
    subtotal: 65,
    discount: 0,
    shipping: 0, // free shipping
    total: 65,
    currency: "ج",
    created_at: "2026-12-05T16:45:00Z",
    notes_ar: "طلبية سريعة",
  },
  {
    id: 4,
    status: "delivered" as const,
    customer_name_ar: "عميلة رابعة",
    customer_name_en: "Fourth Customer",
    customer_phone: "01155555555",
    customer_email: "customer4@mirad.sa",
    province: "مكة المكرمة",
    city: "مكة المكرمة",
    address_detail: "الnear the Kaaba",
    postal_code: "24512",
    items: [
      { name_ar: "باكدغة الملكة", name_en: "Al-Malika Packet", price: 85, quantity: 1, weight: 0.35, free_shipping: true },
    ],
    subtotal: 85,
    discount: 5,
    shipping: 0, // free shipping
    total: 80,
    currency: "ج",
    created_at: "2026-11-30T11:20:00Z",
    notes_ar: "",
  },
  {
    id: 5,
    status: "returned" as const,
    customer_name_ar: "عميلة خامسة",
    customer_phone: "01111111111",
    customer_email: "customer5@mirad.sa",
    province: "الدمام",
    city: "الدمام",
    address_detail: "القرين، شارع الخليج",
    postal_code: "32212",
    items: [
      { name_ar: "باكدغة الحنا الصغيرة", name_en: "Small Henna Packet", price: 25, quantity: 1, weight: 0.15 },
    ],
    subtotal: 25,
    discount: 0,
    shipping: 18,
    total: 43,
    currency: "ج",
    created_at: "2026-11-25T10:00:00Z",
    notes_ar: "تم الإرجاع، المنتج غير مطابق للوصف",
  },
]

// Status labels and colors
const statusLabels: Record<string, { label: string; color: string }> = {
  new: { label: "جديد", color: "yellow-800" },
  processing: { label: "قيد التجهيز", color: "blue-800" },
  shipped: { label: "خرج للشحن", color: "purple-800" },
  delivered: { label: "تم التسليم", color: "green-800" },
  returned: { label: "مرتجع/ملغي", color: "gray-800" },
}

export default function AdminOrdersPage() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  // Check auth
  useEffect(() => {
    const currentUser = getCurrentUser()
    setUser(currentUser)

    if (!currentUser) {
      // No user — will be handled by AuthGuard in parent
    }
  }, [])

  if (!user) {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
        <p className="text-xl text-gray-600">
          يرجى تسجيل الدخول للوصول إلى صفحة الطلبات
        </p>
        <a href="/admin/login" className="mt-4 text-primary-600 hover-underline arabic">
          تسجيل الدخول
        </a>
      </div>
    )
  }

  // Check Moderator permission — Moderator can view orders but not necessarily modify
  const canManageOrders = hasPermission(user, update_order_status)

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-6 arabic">
          <h1 className="text-2xl font-bold arabic">
            إدارة الطلبات
          </h1>
          {user.role === "moderator" && (
            <p className="text-sm text-gray-500 mt-1">
              يمكنك مشاهدة وتحديث حالة الطلبات. لا يمكنك الوصول للإعدادات المالية.
            </p>
          )}
          {user.role === "super_admin" && (
            <p className="text-sm text-gray-500 mt-1">
              لديك صلاحيات كاملة تشمل إدارة الطلبات والإعدادات المالية.
            </p>
          )}
        </header>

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
                    <td className="p-3 arabic font-medium">
                      {`ORDER-${order.id}`}
                    </td>
                    <td className="p-3 arabic">
                      {order.customer_name_ar}
                      {order.customer_email && (
                        <div className="text-xs text-gray-500 mt-1">
                          {order.customer_email}
                        </div>
                      )}
                    </td>
                    <td className="p-3 arabic">{order.province}</td>
                    <td className="p-3 arabic font-bold">
                      {order.total} {order.currency}
                    </td>
                    <td className="p-3 arabic">
                      <span
        className={`inline-block px-2 py-1 text-xs rounded ${statusLabels[order.status]?.color || "gray-800`}>
        {statusLabels[order.status]?.label}
      </span>
                    </td>
                    <td className="p-3 arabic">
                      {/* Status badge + update form for Super Admin */}
                      {canManageOrders && (
                        <>
                          <select
                className="border rounded py-1 px-2 text-arabic"
                onChange={(e) => {
                  const newStatus = e.target.value as keyof typeof statusLabels
                  // In real app, would call API to update order status
                  console.log(`Order ${order.id} status updated to:`, newStatus)
                }}>
                {Object.keys(statusLabels).map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status].label}
                  </option>
                ))}
              </select>
                          <button
                className="ml-2 text-sm text-green-600 hover-underline"
                onClick={() => console.log(`Mark order ${order.id} as delivered`)}
              >
               marked delivered
              </button>
                          {/* WhatsApp button for all users */}
                          <a
                href={`https://wa.me/966501234567?text=مرحباً، أنا مهتمة بطلب ORDER-${order.id}. هل يمكن تأكيد التفاصيل؟`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 text-sm text-teal-600 hover-underline">
                واتساب
              </button>
                        </>
                      )}{/* End canManageOrders */}
                      {/* WhatsApp button for all users */}
                      {!canManageOrders && (
                        <a
                          href={`https://wa.me/966501234567?text=مرحباً، أنا مهتمة بطلب ORDER-${order.id}. هل يمكن تأكيد التفاصيل؟`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-teal-600 hover-underline">
                          واتساب
                        </a>
                      )}

                      {/* Print invoice/shipping label for Super Admin */}
                      {canManageOrders && (
                        <div className="mt-1 flex gap-2">
                          <button
                className="text-sm text-blue-600 hover-underline"
                onClick={() => window.print()}
              >
                طباعة الفاتورة
              </button>
                          <button
                className="text-sm text-blue-600 hover-underline"
                onClick={() => alert("Printing shipping label...")}
              >
                بوليصة الشحن
              </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination and notes */}
        <div className="mt-6 text-sm text-gray-500 arabic">
          إجمالي الطلبات: {demoOrders.length} طلب
          {/* In real app: pagination controls here */}
        </div>
      </div>
    </main>
  )
}