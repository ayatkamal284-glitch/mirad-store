import { useState, useEffect } from "react"
import { hasPermission } from "../../../lib/auth/auth"

// Demo reviews data — would come from DB in production
const demoReviews = [
  {
    id: 1,
    item_id: 1,
    user_name: "عميلة Satisfied",
    rating: 5,
    title_ar: "باكدغة ممتازة",
    title_en: "Excellent Packet",
    comment_ar: "باكدغة حنا رائعة وكانت نتيجة رائعة",
    comment_en: "Excellent henna packet with great results",
    is_approved: true,
    is_featured: true,
    created_at: "2026-12-10T10:30:00Z",
  },
  {
    id: 2,
    item_id: 2,
    user_name: "عميلة نقدية",
    rating: 3,
    title_ar: "جودة مقبولة",
    title_en: "Acceptable Quality",
    comment_ar: "الجودة جيدة ولكن السعر مرتفع قليلاً",
    comment_en: "Quality is good but the price is a bit high",
    is_approved: false,
    is_featured: false,
    created_at: "2026-12-08T14:15:00Z",
  },
  {
    id: 3,
    item_id: 1,
    user_name: "عميلة Regular",
    rating: 4,
    title_ar: "منتج جيد",
    title_en: "Good Product",
    comment_ar: "منتج جيد وسريع التوصيل",
    comment_en: "Good product and fast delivery",
    is_approved: true,
    is_featured: false,
    created_at: "2026-12-05T09:45:00Z",
  },
  {
    id: 4,
    item_id: 3,
    user_name: "عميلة جديدة",
    rating: 2,
    title_ar: "لا أنصح به",
    title_en: "Not Recommended",
    comment_ar: "النتيجة كانت سيئة ولم تستمر طويلاً",
    comment_en: "The result was poor and didn't last long",
    is_approved: false,
    is_featured: false,
    created_at: "2026-12-03T16:30:00Z",
  },
]

export default function AdminReviewsPage() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [editingReview, setEditingReview] = useState<number | null>(null)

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

  // Moderator restriction — moderator can view reviews but not approve
  if (user?.role === "moderator") {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
        <p className="text-xl text-gray-600">
          يمكنك عرض التعليقات ولكن لا يمكنك التصديق أو المميزة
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
          لديك صلاحية super admin فقط، لا يمكنك الوصول لإدارة التعليقات
        </p>
        <a href="/admin" className="mt-4 text-primary-600 hover-underline arabic">
          العودة للوحة التحكم
        </a>
      </div>
    )
  }

  // Handle approve/reject
  const handleApprove = (id: number) => {
    // In a full app, would update the review in DB
    console.log(`Review ${id} approved`)
  }

  const handleReject = (id: number) => {
    // In a full app, would delete/update the review in DB
    console.log(`Review ${id} rejected`)
  }

  const handleFeature = (id: number) => {
    // In a full app, would toggle is_featured in DB
    console.log(`Review ${id} featured status toggled`)
  }

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-6 arabic">
          <h1 className="text-2xl font-bold arabic">
            مراجعة التعليقات
          </h1>
          <p className="text-sm text-gray-500 arabic">
            عرض ومراجعة تعليقات العملاء وتفعيل التي تظهر على الصفحة الرئيسية
          </p>
        </header>

        {loading ? (
          <p className="arabic">جاري التحميل...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full arabic border rounded-lg overflow-hidden">
              <thead>
              <tr className="border-b bg-gray-100">
                <th className="p-3 arabic">التعليق</th>
                <th className="p-3 arabic">التصنيف</th>
                <th className="p-3 arabic">معروض على الصفحة الرئيسية</th>
                <th className="p-3 arabic">الإجراءات</th>
              </tr>
            </thead>
                <tbody>
                  {demoReviews.map((review) => (
                    <tr key={review.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 arabic">
                        <p className="font-medium">{review.comment_ar}</p>
                        <p className="text-xs text-gray-500">
                          بواسطة {review.user_name} - {review.created_at}
                        </p>
                      </td>
                      <td className="p-3 arabic">
                        {review.rating} {'⭐'.repeat(review.rating)}
                      </td>
                      <td className="p-3 arabic">
                        {review.is_approved
                          ? <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">معتمد</span>
                          : <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1non-approved">في انتظار ال</span>
                      }
                    </td>
                    <td className="p-3 arabic">
                      {review.is_featured
                        ? <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1rounded">مميز</span>
                        : <button
                            onClick={() => handleFeature(review.id)}
                            className="text-sm text-purple-600 hover-underline"
                            aria-label="Feature this review"
                          >
                            مميز
                          </button>
                      }
                    </td>
                    <td className="p-3 arabic">
                      {user?.role === "super_admin" ? (
                        <>
                          {review.is_approved ? (
                            <button
                              onClick={() => handleReject(review.id)}
                              className="text-sm text-red-600 hover-underline"
                              aria-label="Reject review"
                            >
                              رفض
                            </button>
                          ) : (
                            <button
                              onClick={() => handleApprove(review.id)}
                              className="text-sm text-green-600 hover-underline"
                              aria-label="Approve review"
                            >
                              قبول
                            </button>
                          )}
                          <button
                            onClick={() => setEditingReview(review.id)}
                            className="text-sm text-purple-600 hover-underline ml-2"
                            aria-label="Edit review"
                          >
                            تعديل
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
          </div>
        )}

        {/* Edit review form (Super Admin only) */}
        {editingReview && isSuperAdmin && (
          <div className="mt-8 p-4 border rounded-lg bg-purple-50">
            <h3 className="font-bold mb-4 arabic">تعليق للتعديل</h3>
            <p className="text-sm text-gray-600 arabic">
              سيظهر هذا التعليق في وضع التعديل حتى يتم الحفظ
            </p>
            <p className="mt-2 arabic">
              ID: {editingReview}
              <br />
              <button
                onClick={() => setEditingReview(null)}
                className="ml-2 text-red-500 hover-underline"
              >
                إلغاء
              </button>
            </p>
          </div>
        )}
      </main>
    </main>
  )
}