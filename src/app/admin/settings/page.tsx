import { useState, useEffect } from "react"
import { hasPermission } from "../../../lib/auth/auth"

// Demo settings data — would come from DB in production
const demoSettings = {
  shipping_rates: [
    { province: "الرياض", price: 15, free_above: null, is_free: false },
    { province: "جدة", price: 20, free_above: null, is_free: false },
    { province: "المدينة المنورة", price: 18, free_above: null, is_free: false },
    { province: "الدمام", price: 22, free_above: null, is_free: false },
    { province: "مكة المكرمة", price: 25, free_above: 150, is_free: true },
  ],
  payment_methods: {
    cod: true,
    wallet: true,
  },
  whatsapp_number: "01107125799",
  instagram_url: "https://instagram.com/mirad.store",
  facebook_url: "https://facebook.com/mirad.store",
  policy_shipping: "يتم الشحن خلال 2-5 أيام عمل للمحافظات المذكورة.",
  policy_return: "يمكن إرجاع المنتج خلال 7 أيام في حالته الأصلية.",
  policy_faq: "أسئلة شائعة: كيف يمكنني الطلب؟ سياسة الشحن والاستبدال، طرق الدفع المتاحة.",
}

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [settings, setSettings] = useState<any>(null)

  // Check auth
  useEffect(() => {
    const currentUser = getCurrentUser()
    setUser(currentUser)

    if (!currentUser) {
      // No user — handled by AuthGuard
    }

    // Initialize settings if null
    if (!settings) {
      setSettings(demoSettings)
    }
    setTimeout(() => {
      setLoading(false)
    }, 500)
  }, [])

  // Moderator restriction — moderator can view but not edit settings
  if (user?.role === "moderator") {
    return (
      <div className="arabic min-h-screen flex items-center justify-center px-4 pb-12">
        <p className="text-xl text-gray-600">
          يمكنك عرض الإعدادات ولكن لا يمكنك تعديلها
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
          لديك صلاحية super admin فقط، لا يمكنك الوصول لإدارة الإعدادات
        </p>
        <a href="/admin" className="mt-4 text-primary-600 hover-underline arabic">
          العودة للوحة التحكم
        </a>
      </div>
    )
  }

  // Handle form save
  const handleSave = () => {
    // In a full app, would save to DB
    console.log("Settings saved:", settings)
  }

  return (
    <main className="arabic">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <header className="mb-6 arabic">
          <h1 className="text-2xl font-bold arabic">
            إعدادات عامة
          </h1>
          <p className="text-sm text-gray-500 arabic">
            عدل أسعار الشحن، طرق الدفع، بيانات التواصل، والسياسات
          </p>
        </header>

        <form onSubmit={e => {
          e.preventDefault()
          handleSave()
        }} className="grid grid-cols-1 gap-6">

          {/* Shipping Rates Section */}
          <div>
            <h2 className="font-bold text-lg mb-4 arabic">
              أسعار الشحن
            </h2>
            <p className="text-sm text-gray-500 arabic">
            modify the shipping rates table below. Each province has a price and optional free shipping threshold.
            </p>
            <table className="w-full arabic border rounded-lg overflow-hidden">
              <thead>
              <tr className="border-b bg-gray-100">
                <th className="p-3 arabic">المحافظة</th>
                <th className="p-3 arabic">السعر (ريال)</th>
                <th className="p-3 arabic">الشحن المجاني فوق</th>
                <th className="p-3 arabic">حالة الشحن المجاني</th>
                <th className="p-3 arabic">الإجراءات</th>
              </tr>
            </thead>
                <tbody>
                  {settings?.shipping_rates.map((rate, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="p-3 arabic font-medium">{rate.province}</td>
                      <td className="p-3 arabic">
                        <input
                          type="number"
                          value={rate.price}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              shipping_rates: settings.shipping_rates.map((r, i) =>
                                i === index ? { ...r, price: Number(e.target.value) } : r
                              ),
                            })
                          }
                          className="w-full px-3 py-2 border rounded text-arabic"
                        />
                      </td>
                      <td className="p-3 arabic">
                        <input
                          type="number"
                          value={rate.free_above ?? ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              shipping_rates: settings.shipping_rates.map((r, i) =>
                                i === index ? { ...r, free_above: e.target.value === '' ? null : Number(e.target.value) } : r
                              ),
                            })
                          }
                          className="w-full px-3 py-2 border rounded text-arabic"
                          placeholder="150"
                        />
                        <span className="text-xs text-gray-500 arabic"> فوق (اختياري)</span>
                      </td>
                      <td className="p-3 arabic">
                        <label className="flex items-center cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={rate.is_free}
                            onChange={() =>
                              setSettings({
                                ...settings,
                                shipping_rates: settings.shipping_rates.map((r, i) =>
                                  i === index ? { ...r, is_free: !rate.is_free } : r
                                ),
                              })
                            }
                            className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                          />free
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Payment Methods Section */}
            <div>
              <h2 className="font-bold text-lg mb-4 arabic">
                طرق الدفع
              </h2>
              <p className="text-sm text-gray-500 arabic">
                تفعيل/تعطيل طرق الدفع المتاحة في المتجر
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings?.payment_methods?.cod ?? true}
                      onChange={() =>
                        setSettings({
                          ...settings,
                          payment_methods: {
                            ...settings.payment_methods,
                            cod: !settings.payment_methods?.cod,
                          },
                        })
                      }
                      className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                    />
                    <span className="ml-3 text-arabic">
                      الدفع عند الاستلام (COD)
                    </span>
                  </label>
                </div>
                <div>
                  <label className="flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={settings?.payment_methods?.wallet ?? true}
                      onChange={() =>
                        setSettings({
                          ...settings,
                          payment_methods: {
                            ...settings.payment_methods,
                            wallet: !settings.payment_methods?.wallet,
                          },
                        })
                      }
                      className="w-4 h-4 rounded border-gray-500 focus:ring-primary-600"
                    />
                    <span className="ml-3 text-arabic">
                      المحافظ الإلكترونية
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* WhatsApp Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                رقم واتساب
              </label>
              <input
                type="text"
                value={settings?.whatsapp_number ?? ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsapp_number: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border rounded text-arabic"
                placeholder="01107125799"
              />
            </div>

            {/* Social Media Links */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                روابط السوشيال ميديا
              </label>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                    إنستجرام
                  </label>
                  <input
                    type="text"
                    value={settings?.instagram_url ?? ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        instagram_url: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border rounded text-arabic"
                    placeholder="https://instagram.com/mirad.store"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                    فيسبوك
                  </label>
                  <input
                    type="text"
                    value={settings?.facebook_url ?? ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        facebook_url: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border rounded text-arabic"
                    placeholder="https://facebook.com/mirad.store"
                  />
                </div>
              </div>
            </div>

            {/* Policy Pages */}
            <div>
              <h2 className="font-bold text-lg mb-4 arabic">
                سياسات الموقع
              </h2>
              <p className="text-sm text-gray-500 arabic">
                عدل نصوص politiques (الشحن، الإرجاع، الأسئلة الشائعة)
              </p>

              {/* Shipping Policy */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                  سياسة الشحن
                  <span className="text-xs text-gray-500 ml-2">(مطلوب)</span>
                </label>
                <textarea
                  value={settings?.policy_shipping ?? ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      policy_shipping: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border rounded text-arabic h-24"
                  rows={3}
                  placeholder="يتم الشحن خلال 2-5 أيام عمل للمحافظات المذكورة."
                ></textarea>
              </div>

              {/* Return Policy */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                  سياسة الإرجاع
                  <span className="text-xs text-gray-500 ml-2">(مطلوب)</span>
                </label>
                <textarea
                  value={settings?.policy_return ?? ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      policy_return: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border rounded text-arabic h-24"
                  rows={3}
                  placeholder="يمكن إرجاع المنتج خلال 7 أيام في حالته الأصلية."
                ></textarea>
              </div>

              {/* FAQ Policy */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 arabic">
                  الأسئلة الشائعة
                  <span className="text-xs text-gray-500 ml-2">(مطلوب)</span>
                </label>
                <textarea
                  value={settings?.policy_faq ?? ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      policy_faq: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border rounded text-arabic h-48"
                  rows={6}
                  placeholder="أسئلة شائعة: كيف يمكنني الطلب؟ سياسة الشحن والاستبدال، طرق الدفع المتاحة."
                ></textarea>
              </div>
            </div>
          </div>

          {/* Save button */}
          <div className="mt-8 flex justify-end">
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