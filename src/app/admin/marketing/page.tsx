"use client"

/**
 * التسويق: تعديل الشريط الإعلاني العلوي وروابط التواصل،
 * مع معاينة فورية لما سيظهر في المتجر.
 */

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  DEFAULT_STORE_CONTENT,
  readStoreContent,
  saveStoreContent,
  type StoreContentSettings,
} from "@/lib/store/settings"

export default function AdminMarketingPage() {
  const [form, setForm] = useState<StoreContentSettings>(DEFAULT_STORE_CONTENT)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    setForm(readStoreContent())
    setReady(true)
  }, [])

  const patch = (value: Partial<StoreContentSettings>) =>
    setForm((current) => ({ ...current, ...value }))

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault()
    const saved = saveStoreContent(form)
    setForm(saved)
    setMessage("تم الحفظ — التعديل ظاهر الآن في المتجر (قد تحتاج الصفحة المفتوحة لتحديث بسيط).")
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-primary-950">إعدادات التسويق</h1>
          <p className="mt-1 text-sm text-gray-600">
            عدّلي الشريط الإعلاني العلوي وروابط السوشيال ميديا بسرعة، وشاهدي المعاينة
            قبل الحفظ.
          </p>
        </header>

        {message ? (
          <div className="mb-5 rounded-brand border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800" role="status">
            {message}
          </div>
        ) : null}

        <section className="mb-6 overflow-hidden rounded-brand border border-primary-200 shadow-sm">
          <div className="bg-accent-500 px-4 py-2 text-center text-xs font-medium text-primary-950 sm:text-sm">
            {form.announcementText || "نص الشريط الإعلاني سيظهر هنا"}
          </div>
          <div className="bg-primary-900 px-4 py-3 text-center text-xs text-primary-100">
            معاينة الشريط أعلى المتجر
          </div>
        </section>

        {ready ? (
          <form onSubmit={handleSave} className="space-y-5">
            <section className="card">
              <h2 className="mb-3 font-bold text-primary-950">الشريط الإعلاني العلوي</h2>
              <label htmlFor="announcement" className="mb-1 block text-xs font-medium text-gray-600">
                النص
              </label>
              <textarea
                id="announcement"
                value={form.announcementText}
                onChange={(event) => patch({ announcementText: event.target.value })}
                className="input-field min-h-20"
                rows={2}
                maxLength={180}
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-gray-500">{form.announcementText.length}/180 حرفاً</span>
                <button
                  type="button"
                  onClick={() => patch({ announcementText: DEFAULT_STORE_CONTENT.announcementText })}
                  className="text-[11px] font-medium text-primary-700 hover:underline"
                >
                  استعادة النص الافتراضي
                </button>
              </div>
            </section>

            <section className="card">
              <h2 className="mb-3 font-bold text-primary-950">بيانات التواصل</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm sm:col-span-2">
                  <span className="mb-1 block text-xs font-medium text-gray-600">رقم واتساب</span>
                  <input
                    value={form.whatsappNumber}
                    onChange={(event) => patch({ whatsappNumber: event.target.value })}
                    className="input-field numeric"
                    dir="ltr"
                    placeholder="01107125799"
                  />
                  <span className="mt-1 block text-[11px] text-gray-500">
                    يُستخدم في الهيدر والفوتر وصفحتي التواصل والسياسات وأزرار واتساب.
                  </span>
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-xs font-medium text-gray-600">رابط إنستغرام</span>
                  <input
                    value={form.instagramUrl}
                    onChange={(event) => patch({ instagramUrl: event.target.value })}
                    className="input-field"
                    dir="ltr"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-xs font-medium text-gray-600">رابط فيسبوك</span>
                  <input
                    value={form.facebookUrl}
                    onChange={(event) => patch({ facebookUrl: event.target.value })}
                    className="input-field"
                    dir="ltr"
                  />
                </label>
              </div>
            </section>

            <section className="card">
              <h2 className="mb-1 font-bold text-primary-950">الكوبونات</h2>
              <p className="text-sm text-gray-600">
                مولّد كوبونات الخصم انتقل إلى قسم مستقل: إنشاء، تعديل، تعطيل، والحد
                الأدنى للطلب وعدد مرات الاستخدام.
              </p>
              <Link
                href="/admin/coupons/"
                className="mt-3 inline-flex rounded-brand border border-primary-200 bg-primary-50 px-4 py-2 text-sm font-bold text-primary-800 hover:bg-primary-100"
              >
                فتح مولّد الكوبونات ←
              </Link>
            </section>

            <div className="flex justify-end">
              <button type="submit" className="btn-primary px-8">
                حفظ التغييرات
              </button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-gray-500">جارٍ التحميل…</p>
        )}
      </div>
    </main>
  )
}
