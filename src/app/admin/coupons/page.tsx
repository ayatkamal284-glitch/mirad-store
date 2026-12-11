import { useState, useEffect } from "react"
import { hasPermission } from "../../../lib/auth/auth"
import { applyCouponToCart, validateCoupon, incrementCouponUsage } from "@/lib/coupons/coupons"

// Demo coupons data — would come from DB in production
const demoCoupons = [
  {
    id: 1,
    code: "WELCOME10",
    type: "percentage" as const,
    value: 10,
    min_order_amount: 50,
    max_uses: null,
    uses_count: 12,
    is_active: true,
    brand_id: "mirad",
  },
  {
    id: 2,
    code: "SAVE5",
    type: "fixed" as const,
    value: 5,
    min_order_amount: null,
    max_uses: null,
    uses_count: 8,
    is_active: true,
    brand_id: "mirad",
  },
]

export default function AdminCouponsPage() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  // Check auth
  useEffect(() => {
    const currentUser = getCurrentUser()
    setUser(currentUser)

    if (!currentUser) {
      // No user — handled by AuthGuard
    }

    setTimeout(() => {
      setLoading(false)
    }, 500)
  }, [])

  // Moderator restriction — moderator can view coupons but not create/edit
  if (user?.role === "moderator") {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
        <p className="text-xl text-gray-600">
          يمكنك عرض الكوبونات ولكن لا يمكنك إنشاؤها أو تعديلها
        </p>
        <a href="/admin/orders" className="mt-4 text-primary-600 hover-underline arabic">
          إدارة الطلبات
        </a>
      </div>
    )
  }

  // Super Admin only check
  if (user?.role !== "super_admin" && !hasPermission(user, manage_admins)) {
    return (
      <div className="arabic text-center p-8">
        <h2 className="text-2xl font-bold text-red-600 arabic">
          وصول غير مصرح
        </h2>
        <p className="text-gray-600 arabic mb-4">
          لديك صلاحية super admin فقط، لا يمكنك الوصول لإدارة الكوبونات
        </p>
        <a href="/admin" className="mt-4 text-primary-600 hover-underline arabic">
          العودة للوحة التحكم
        </a>
      </div>
    )
  }

  // Handle form submission
  const [form, setForm] = useState({
    code: "",
    type: "percentage" as "percentage" | "fixed",
    value: 10,
    min_order_amount: 50,
    max_uses: null,
    is_active: true,
  })

  const handleSave = () => {
    // In a full app, would save to DB
    incrementCouponUsage(form.code)
    // Reset form
    setForm({
      code: "",
      type: "percentage",
      value: 10,
      min_order_amount: 50,
      max_uses: null,
      is_active: true,
    })
  }

  // Handle toggle active
  const handleToggle = (id: number) => {
    // In a full app, would update DB
    console.log(`Coupon ${id} toggled`)
  }

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-6 arabic">
          <h1 className="text-2xl font-bold arabic">
            إدارة الكوبونات
          </h1>
          <p className="text-sm text-gray-500 arabic">
            أضف، عدل، وحلل أكواد الخصم
          </p>
        </header>

        {/* Form section */}
        <div className="mb-6 p-4 border rounded-lg bg-gray-50">
          <h2 className="font-bold mb-4 arabic">إضافة كوبون جديد</h2>
          <form className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                كود الكوبون
              </label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full px-3 py-2 border rounded text-arabic"
                placeholder="WELCOME10"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                النوع
              </label>
              <div className="space-y-2">
                <label className="flex items-center cursor-pointer select-none">
                  <input
                    type="radio"
                    name="type"
                    value="percentage"
                    checked={form.type === "percentage"}
                    onChange={() => setForm({ ...form, type: "percentage" })}
                    className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                  />
                  نسبة مئوية
                </label>
                <label className="flex items-center cursor-pointer select-none">
                  <input
                    type="radio"
                    name="type"
                    value="fixed"
                    checked={form.type === "fixed"}
                    onChange={() => setForm({ ...form, type: "fixed" })}
                    className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                  />
                  مبلغ ثابت
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                قيمة الكوبون
              </label>
              <input
                type="number"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded text-arabic"
                min="1"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                الحد الأدنى للطلب
              </label>
              <input
                type="number"
                value={form.min_order_amount}
                onChange={(e) =>
                  setForm({ ...form, min_order_amount: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded text-arabic"
                min="0"
                placeholder="50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                مرات الاستخدام الأقصى
              </label>
              <input
                type="number"
                value={form.max_uses ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    max_uses: e.target.value === '' ? null : Number(e.target.value),
                  })}
                className="w-full px-3 py-2 border rounded text-arabic"
                placeholder="لا يوجد حد (unlimited)"
              />
              <p className="text-xs text-gray-500 arabic mt-1">
                الاسم للرقم 0 أو تركه فارغًا لـ unlimited
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                الحالة
              </label>
              <label className="flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={() => setForm({ ...form, is_active: !form.is_active })}
                  className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                />
                فعال
              </label>
            </div>
          </form>
        </header>

        {/* Coupons list */}
        <div className="overflow-x-auto">
          <table className="w-full arabic border rounded-lg overflow-hidden">
            <thead>
              <tr className="border-b bg-gray-100">
                <th className="p-3 arabic">كود الكوبون</th>
                <th className="p-3 arabic">النوع</th>
                <th className="p-3 arabic">القيمة</th>
                <th className="p-3 arabic">الحد الأدنى</th>
                <th className="p-3 arabic"> مرات الاستخدام</th>
                <th className="p-3 arabic">الحالة</th>
                <th className="p-3 arabic">الإجراءات</th>
              </thead>
              <tbody>
                {demoCoupons.map((coupon) => (
                  <tr key={coupon.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 arabic font-medium">{coupon.code}</td>
                    <td className="p-3 arabic">
                      {coupon.type === 'percentage' ? 'نسبة مئوية' : 'مبلغ ثابت'}
                    </td>
                    <td className="p-3 arabic font-bold">
                      {coupon.type === 'percentage'
                        ? `${coupon.value}%`
                        : `${coupon.value} ر.س`}
                    </td>
                    <td className="p-3 arabic">
                      {coupon.min_order_amount ?? 'لا يوجد'}
                    </td>
                    <td className="p-3 arabic">
                      {coupon.max_uses ?? 'لا يوجد حد'}
                    </td>
                    <td className="p-3 arabic">
                      {coupon.is_active
                        ? <span className="bg-green-100 text-green-800 text-xs px-2 py-1rounded">فعال</span>
                        : <span className="bg-gray-200 text-gray-600 text-xs px-2 py-1rounded">معطل</span>
                      }
                    </td>
                    <td className="p-3 arabic">
                      {user?.role === "super_admin" ? (
                        <>
                          <button
                            onClick={() => handleToggle(coupon.id)}
                            className="text-sm text-yellow-600 hover-underline"
                            aria-label="Toggle coupon status"
                          >
                            تفعيل/تعطيل
                          </button>
                        </>
                      ) : (
                        '<span className="text-sm text-gray-400">مقيد</span>'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </table>
        </div>

        {/* Form footer - Super Admin only */}
        {user?.role === "super_admin" && (
          <div className="mt-6 p-4 border rounded-lg bg-gray-50">
            <h3 className="font-bold mb-3 arabic">إحصائيات الاستخدام</h3>
            <p className="text-sm text-gray-500 arabic">
              WELCOME10 تم استخدامه {demoCoupons[0]?.uses_count ?? 0} مرة
            </p>
            <p className="text-sm text-gray-500 arabic">
              SAVE5 تم استخدامه {demoCoupons[1]?.uses_count ?? 0} مرة
            </p>
          </div>
        )}
      </main>
    </main>
  )
}