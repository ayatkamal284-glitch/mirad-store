"use client"

/**
 * التسويق: تعديل الشريط الإعلاني العلوي وروابط التواصل،
 * مع معاينة فورية لما سيظهر في المتجر وزر حفظ مستقل لكل بند.
 */

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  DEFAULT_STORE_CONTENT,
  getStoreContentDefaults,
  readStoreContent,
  saveStoreContent,
  STORE_CONTENT_UPDATED_EVENT,
  type StoreContentSettings,
} from "@/lib/store/settings"
import { useActiveBrand } from "@/lib/brand/use-brand"

type Status = { state: "idle" | "saving" | "saved" | "error"; text?: string }

function StatusLine({ status }: { status: Status }) {
  if (status.state === "idle") return null
  const tone =
    status.state === "saved"
      ? "text-green-700"
      : status.state === "error"
        ? "text-red-700"
        : "text-gray-500"
  return (
    <span className={`text-[11px] font-bold ${tone}`} role="status">
      {status.text ??
        (status.state === "saving" ? "جاري الحفظ..." : status.state === "saved" ? "تم الحفظ" : "خطأ")}
    </span>
  )
}

export default function AdminMarketingPage() {
  const [form, setForm] = useState<StoreContentSettings>(DEFAULT_STORE_CONTENT)
  const [ready, setReady] = useState(false)
  const [announcementStatus, setAnnouncementStatus] = useState<Status>({ state: "idle" })
  const [contactStatus, setContactStatus] = useState<Status>({ state: "idle" })
  const { brand } = useActiveBrand()

  useEffect(() => {
    const load = () => {
      setForm(readStoreContent())
      setReady(true)
    }
    load()
    window.addEventListener(STORE_CONTENT_UPDATED_EVENT, load)
    return () => window.removeEventListener(STORE_CONTENT_UPDATED_EVENT, load)
  }, [brand])

  const patch = (value: Partial<StoreContentSettings>) =>
    setForm((current) => ({ ...current, ...value }))

  const save = async (
    key: "announcement" | "contact",
    patchValue: Partial<StoreContentSettings>,
  ) => {
    const setStatus = key === "announcement" ? setAnnouncementStatus : setContactStatus
    setStatus({ state: "saving", text: "جاري الحفظ..." })
    const result = await saveStoreContent(patchValue)
    if (result.ok) {
      setForm(result.settings)
      setStatus({ state: "saved", text: "تم الحفظ في قاعدة البيانات" })
    } else {
      setStatus({ state: "error", text: result.error ?? "تعذّر الحفظ." })
    }
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-primary-950">إعدادات التسويق</h1>
          <p className="mt-1 text-sm text-gray-600">
            عدّلي الشريط الإعلاني العلوي وروابط السوشيال ميديا بسرعة، واحفظي كل بند على
            حدة بعد معاينته.
          </p>
        </header>

        <section className="mb-6 overflow-hidden rounded-brand border border-primary-200 shadow-sm">
          <div className="bg-accent-500 px-4 py-2 text-center text-xs font-medium text-primary-950 sm:text-sm">
            {form.announcementText || "نص الشريط الإعلاني سيظهر هنا"}
          </div>
          <div className="bg-primary-900 px-4 py-3 text-center text-xs text-primary-100">
            معاينة الشريط أعلى المتجر
          </div>
        </section>

        {ready ? (
          <div className="space-y-5">
            <section className="card">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-primary-950">الشريط الإعلاني العلوي</h2>
                <StatusLine status={announcementStatus} />
              </div>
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
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-gray-500">
                  {form.announcementText.length}/180 حرفاً
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      patch({ announcementText: getStoreContentDefaults().announcementText })
                    }
                    className="text-[11px] font-medium text-primary-700 hover:underline"
                  >
                    استعادة النص الافتراضي
                  </button>
                  <button
                    type="button"
                    disabled={announcementStatus.state === "saving"}
                    onClick={() =>
                      void save("announcement", { announcementText: form.announcementText })
                    }
                    className="btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
                  >
                    {announcementStatus.state === "saving" ? "جاري الحفظ..." : "حفظ الشريط"}
                  </button>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-primary-950">بيانات التواصل</h2>
                <StatusLine status={contactStatus} />
              </div>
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
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  disabled={contactStatus.state === "saving"}
                  onClick={() =>
                    void save("contact", {
                      whatsappNumber: form.whatsappNumber,
                      instagramUrl: form.instagramUrl,
                      facebookUrl: form.facebookUrl,
                    })
                  }
                  className="btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
                >
                  {contactStatus.state === "saving" ? "جاري الحفظ..." : "حفظ بيانات التواصل"}
                </button>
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
                فتح مولّد الكوبونات
              </Link>
            </section>
          </div>
        ) : (
          <p className="text-sm text-gray-500">جارٍ التحميل…</p>
        )}
      </div>
    </main>
  )
}
