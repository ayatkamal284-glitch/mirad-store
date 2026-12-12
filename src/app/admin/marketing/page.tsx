"use client";
import { useState } from "react"
import { hasPermission } from "../../../lib/auth/auth"

// Demo marketing data — would come from DB/storage in production
const demoMarketing = {
  top_banner_text: "تخفيضات خاصة - خصم حتى 30%",
  instagram_url: "https://instagram.com/mirad.store",
  facebook_url: "https://facebook.com/mirad.store",
  twitter_url: "", // not used
}

export default function AdminMarketingPage() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [form, setForm] = useState({
    top_banner_text: demoMarketing.top_banner_text,
    instagram_url: demoMarketing.instagram_url,
    facebook_url: demoMarketing.facebook_url,
  })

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

  // Moderator restriction — moderator can view but not edit marketing
  if (user?.role === "moderator") {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
        <p className="text-xl text-gray-600">
          يمكنك عرض إعدادات التسويق ولكن لا يمكنك تعديلها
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
          لديك صلاحية super admin فقط، لا يمكنك الوصول لإعدادات التسويق
        </p>
        <a href="/admin" className="mt-4 text-primary-600 hover-underline arabic">
          العودة للوحة التحكم
        </a>
      </div>
    )
  }

  // Handle form save
  const handleSave = () => {
    // In a full app, would save to DB/storage
    console.log("Marketing settings saved:", form)
    // Would update the storefront banner text in real-time
  }

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-6 arabic">
          <h1 className="text-2xl font-bold arabic">
            إعدادات التسويق
          </h1>
          <p className="text-sm text-gray-500 arabic">
            عدل نصوص البانر العلوي وروابط السوشيال ميديا
          </p>
        </header>

        <form onSubmit={e => {
          e.preventDefault()
          handleSave()
        }} className="space-y-6">
          {/* Top Banner Text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              نص البانر العلوي
            </label>
            <textarea
              value={form.top_banner_text}
              onChange={(e) => setForm({ ...form, top_banner_text: e.target.value })}
              className="w-full px-3 py-2 border rounded text-arabic h-24"
              rows={4}
              placeholder="تخفيضات خاصة - خصم حتى 30%"
            ></textarea>
          </div>

          {/* Instagram */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              رابط إنستجرام
            </label>
            <input
              type="text"
              value={form.instagram_url}
              onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
              className="w-full px-3 py-2 border rounded text-arabic"
              placeholder="https://instagram.com/mirad.store"
            />
          </div>

          {/* Facebook */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
              رابط فيسبوك
            </label>
            <input
              type="text"
              value={form.facebook_url}
              onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
              className="w-full px-3 py-2 border rounded text-arabic"
              placeholder="https://facebook.com/mirad.store"
            />
          </div>

          {/* Save button */}
          <div>
            <button
              type="submit"
              className="w-full bg-primary-600 text-white px-6 py-3 rounded text-lg hover:bg-primary-500 transition-colors"
            >
              حفظ التغييرات
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}