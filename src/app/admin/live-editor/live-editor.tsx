"use client"

/**
 * المحرر المباشر (Live Editor) — تحرير نصوص صفحات المتجر الأساسية من حقول
 * منظّمة (بدون JSON)، مع معاينة فورية على قياس الموبايل أو الكمبيوتر،
 * وإدارة بانرات الأقسام. الوصول محصور بالمديرة العامة عبر حارس المسارات.
 */

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  PAGE_CONTENT_SCHEMA,
  countCustomFields,
  getPageSchema,
  getPageValues,
  resetPageValues,
  savePageValues,
  type PageKey,
} from "@/lib/store/page-content"
import { BannerManager } from "./banner-manager"

type PreviewDevice = "mobile" | "desktop"
type Tab = "pages" | "banners"

export default function LiveEditor() {
  const [tab, setTab] = useState<Tab>("pages")
  const [page, setPage] = useState<PageKey>("home")
  const [values, setValues] = useState<Record<string, string>>(() => getPageValues("home"))
  const [savedValues, setSavedValues] = useState<Record<string, string>>(() =>
    getPageValues("home"),
  )
  const [device, setDevice] = useState<PreviewDevice>("desktop")
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  )

  const schema = useMemo(() => getPageSchema(page), [page])
  const isDirty = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(savedValues),
    [values, savedValues],
  )

  useEffect(() => {
    const next = getPageValues(page)
    setValues(next)
    setSavedValues(next)
    setMessage(null)
  }, [page])

  const handleChange = (key: string, value: string) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const handleSave = () => {
    savePageValues(page, values)
    const next = getPageValues(page)
    setValues(next)
    setSavedValues(next)
    setMessage({
      type: "success",
      text: `تم حفظ تعديلات «${schema.label}» — ظاهرة الآن في المتجر.`,
    })
  }

  const handleReset = () => {
    resetPageValues(page)
    const next = getPageValues(page)
    setValues(next)
    setSavedValues(next)
    setMessage({
      type: "success",
      text: `تمت استعادة النصوص الأصلية لصفحة «${schema.label}».`,
    })
  }

  const handleCancel = () => {
    setValues(savedValues)
    setMessage(null)
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">المحرر المباشر</h1>
            <p className="mt-1 text-sm text-gray-600">
              عدّلي نصوص الصفحات الأساسية من حقول واضحة، وشاهدي النتيجة على الموبايل أو
              الكمبيوتر قبل الحفظ.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={schema.route}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-brand border border-primary-200 bg-white px-4 py-2 text-sm font-medium text-primary-800 hover:bg-primary-50"
            >
              فتح الصفحة ↗
            </Link>
          </div>
        </header>

        {/* تبويبات */}
        <div className="mb-5 flex flex-wrap gap-2">
          {(
            [
              ["pages", "محتوى الصفحات"],
              ["banners", "بانرات الأقسام"],
            ] as [Tab, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`rounded-full border px-4 py-2 text-sm font-bold transition-colors ${
                tab === value
                  ? "border-primary-700 bg-primary-700 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
              aria-pressed={tab === value}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "banners" ? (
          <BannerManager />
        ) : (
          <>
            {message ? (
              <div
                className={`mb-5 rounded-brand border px-4 py-3 text-sm ${
                  message.type === "success"
                    ? "border-green-200 bg-green-50 text-green-800"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
                role="status"
              >
                {message.text}
              </div>
            ) : null}

            <div className="grid gap-6 xl:grid-cols-[0.8fr_1.1fr_1fr]">
              {/* التنقل بين الصفحات */}
              <aside className="card self-start xl:sticky xl:top-32">
                <h2 className="mb-2 font-bold text-primary-950">الصفحات</h2>
                <p className="mb-3 text-[11px] leading-6 text-gray-500">
                  اختاري الصفحة لتعديل نصوصها. تُحفظ كل صفحة على حدة.
                </p>
                <nav className="space-y-1.5" aria-label="صفحات المحرر">
                  {PAGE_CONTENT_SCHEMA.map((entry) => {
                    const custom = countCustomFields(entry.id)
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setPage(entry.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-brand border px-3 py-2 text-right text-sm transition-colors ${
                          page === entry.id
                            ? "border-primary-700 bg-primary-700 font-bold text-white"
                            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                        aria-pressed={page === entry.id}
                      >
                        <span>{entry.label}</span>
                        {custom > 0 ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              page === entry.id
                                ? "bg-accent-500 text-primary-950"
                                : "bg-primary-100 text-primary-800"
                            }`}
                          >
                            {custom} معدّل
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </nav>
              </aside>

              {/* حقول التحرير */}
              <section className="card">
                <h2 className="font-bold text-primary-950">
                  {schema.label} <span className="text-xs font-normal text-gray-500">({schema.route})</span>
                </h2>
                <p className="mt-1 text-sm text-gray-600">{schema.description}</p>

                <form
                  className="mt-4 space-y-4"
                  onSubmit={(event) => {
                    event.preventDefault()
                    handleSave()
                  }}
                >
                  {schema.fields.map((field) => (
                    <label key={field.key} className="block text-sm">
                      <span className="mb-1 flex items-center justify-between gap-2">
                        <span className="font-bold text-primary-900">{field.label}</span>
                        {field.multiline ? (
                          <span className="text-[10px] text-gray-400">
                            {values[field.key]?.length ?? 0} حرفاً
                          </span>
                        ) : null}
                      </span>
                      {field.multiline ? (
                        <textarea
                          value={values[field.key] ?? ""}
                          onChange={(event) => handleChange(field.key, event.target.value)}
                          className="input-field min-h-24"
                          rows={4}
                          aria-label={field.label}
                        />
                      ) : (
                        <input
                          value={values[field.key] ?? ""}
                          onChange={(event) => handleChange(field.key, event.target.value)}
                          className="input-field"
                          aria-label={field.label}
                        />
                      )}
                      {field.hint ? (
                        <span className="mt-1 block text-[11px] text-gray-500">{field.hint}</span>
                      ) : null}
                    </label>
                  ))}

                  <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
                    <button type="submit" disabled={!isDirty} className="btn-primary disabled:opacity-50">
                      حفظ التعديلات
                    </button>
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={!isDirty}
                      className="rounded-brand border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-brand border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100"
                    >
                      استعادة الافتراضي
                    </button>
                    {isDirty ? (
                      <span className="text-xs font-bold text-amber-700">
                        توجد تغييرات غير محفوظة
                      </span>
                    ) : null}
                  </div>
                </form>
              </section>

              {/* المعاينة */}
              <section className="card self-start xl:sticky xl:top-32">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-primary-950">معاينة</h2>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDevice("mobile")}
                      className={`rounded-brand border px-3 py-1.5 text-xs font-bold ${
                        device === "mobile"
                          ? "border-primary-700 bg-primary-700 text-white"
                          : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                      aria-pressed={device === "mobile"}
                    >
                      معاينة الموبايل
                    </button>
                    <button
                      type="button"
                      onClick={() => setDevice("desktop")}
                      className={`rounded-brand border px-3 py-1.5 text-xs font-bold ${
                        device === "desktop"
                          ? "border-primary-700 bg-primary-700 text-white"
                          : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                      aria-pressed={device === "desktop"}
                    >
                      معاينة الكمبيوتر
                    </button>
                  </div>
                </div>

                <div className="rounded-brand bg-gray-100 p-3">
                  <div
                    className={`mx-auto overflow-hidden bg-white shadow-sm transition-all ${
                      device === "mobile"
                        ? "w-full max-w-[375px] rounded-[1.6rem] border-4 border-gray-800"
                        : "w-full rounded-brand border border-gray-200"
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between gap-2 bg-primary-900 px-3 text-[10px] text-primary-100 ${
                        device === "mobile" ? "h-7" : "h-8"
                      }`}
                    >
                      <span className="truncate">{schema.label}</span>
                      <span className="numeric" dir="ltr">
                        {device === "mobile" ? "375px" : "100%"}
                      </span>
                    </div>
                    <div className="max-h-[26rem] space-y-3 overflow-y-auto p-4">
                      {schema.fields.map((field) => {
                        const value = values[field.key] ?? ""
                        if (field.role === "eyebrow") {
                          return (
                            <p key={field.key} className="text-[11px] font-bold text-accent-700">
                              {value}
                            </p>
                          )
                        }
                        if (field.role === "title") {
                          return (
                            <h3 key={field.key} className="text-lg font-bold leading-7 text-primary-950">
                              {value}
                            </h3>
                          )
                        }
                        return (
                          <p key={field.key} className="whitespace-pre-line text-xs leading-6 text-gray-600">
                            {value}
                          </p>
                        )
                      })}
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-[11px] leading-6 text-gray-500">
                  المعاينة تعرض الحقول كما ستظهر في الصفحة. التغييرات تُنشر في المتجر بعد
                  الضغط على «حفظ التعديلات».
                </p>
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
