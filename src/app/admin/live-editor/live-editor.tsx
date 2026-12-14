"use client"

/**
 * المحرر المباشر (Live Editor) — تحرير نصوص صفحات المتجر الأساسية من حقول
 * منظّمة (بدون JSON)، مع معاينة فورية على قياس الموبايل أو الكمبيوتر،
 * وإدارة بانرات الأقسام.
 *
 * كل حقل له زر حفظ مستقل يعرض حالته (جاري الحفظ / تم الحفظ / خطأ)، والحفظ
 * يكتب فعلياً في Neon ويُبطل كاش المتجر. الوصول محصور بالمديرة العامة عبر
 * حارس المسارات.
 */

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  PAGE_CONTENT_SCHEMA,
  countCustomFields,
  getPageSchema,
  getPageValues,
  resetPageField,
  savePageField,
  type EditableField,
  type PageKey,
} from "@/lib/store/page-content"
import { BannerManager } from "./banner-manager"

type PreviewDevice = "mobile" | "desktop"
type Tab = "pages" | "banners"
type SaveState = "idle" | "saving" | "saved" | "error"
type Status = { state: SaveState; text?: string }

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

function FieldEditor({
  page,
  field,
  value,
  onSaved,
}: {
  page: PageKey
  field: EditableField
  value: string
  onSaved: (value: string) => void
}) {
  const [draft, setDraft] = useState(value)
  const [status, setStatus] = useState<Status>({ state: "idle" })

  useEffect(() => {
    setDraft(value)
  }, [value])

  useEffect(() => {
    setStatus({ state: "idle" })
  }, [page])

  const dirty = draft !== value
  const saving = status.state === "saving"

  const handleChange = (next: string) => {
    setDraft(next)
    if (status.state !== "idle") setStatus({ state: "idle" })
  }

  const handleSave = async () => {
    setStatus({ state: "saving", text: "جاري الحفظ..." })
    const result = await savePageField(page, field.key, draft)
    if (result.ok) {
      setStatus({ state: "saved", text: "تم الحفظ — ظاهر الآن في المتجر" })
      onSaved(draft)
    } else {
      setStatus({ state: "error", text: result.error ?? "تعذّر الحفظ." })
    }
  }

  const handleReset = async () => {
    setStatus({ state: "saving", text: "جاري الاستعادة..." })
    const result = await resetPageField(page, field.key)
    if (result.ok) {
      setStatus({ state: "saved", text: "أُعيد النص الافتراضي" })
      onSaved(field.defaultValue)
    } else {
      setStatus({ state: "error", text: result.error ?? "تعذّرت الاستعادة." })
    }
  }

  return (
    <article className="rounded-brand border border-gray-100 p-3">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`field-${field.key}`} className="text-sm font-bold text-primary-900">
          {field.label}
        </label>
        <span className="text-[10px] text-gray-400">
          {field.multiline ? `${draft.length} حرفاً` : ""}
        </span>
      </div>
      {field.multiline ? (
        <textarea
          id={`field-${field.key}`}
          value={draft}
          onChange={(event) => handleChange(event.target.value)}
          className="input-field min-h-20"
          rows={3}
        />
      ) : (
        <input
          id={`field-${field.key}`}
          value={draft}
          onChange={(event) => handleChange(event.target.value)}
          className="input-field"
        />
      )}
      {field.hint ? (
        <span className="mt-1 block text-[11px] text-gray-500">{field.hint}</span>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || !dirty}
          className="btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
        >
          {saving ? "جاري الحفظ..." : "حفظ هذا البند"}
        </button>
        <button
          type="button"
          onClick={() => void handleReset()}
          disabled={saving}
          className="rounded-brand border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          استعادة الافتراضي
        </button>
        <StatusLine status={status} />
        {dirty && status.state !== "saving" ? (
          <span className="text-[11px] text-amber-700">تغيير غير محفوظ</span>
        ) : null}
      </div>
    </article>
  )
}

export default function LiveEditor() {
  const [tab, setTab] = useState<Tab>("pages")
  const [page, setPage] = useState<PageKey>("home")
  const [values, setValues] = useState<Record<string, string>>(() => getPageValues("home"))
  const [device, setDevice] = useState<PreviewDevice>("desktop")

  const schema = useMemo(() => getPageSchema(page), [page])

  useEffect(() => {
    setValues(getPageValues(page))
  }, [page])

  const handleSaved = (field: string, value: string) =>
    setValues((current) => ({ ...current, [field]: value }))

  return (
    <main className="arabic">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">المحرر المباشر</h1>
            <p className="mt-1 text-sm text-gray-600">
              عدّلي نصوص الصفحات والموقع من حقول واضحة، واحفظي كل بند على حدة، وشاهدي
              النتيجة على الموبايل أو الكمبيوتر.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={schema.route}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-brand border border-primary-200 bg-white px-4 py-2 text-sm font-medium text-primary-800 hover:bg-primary-50"
            >
              فتح الصفحة
            </Link>
          </div>
        </header>

        {/* تبويبات */}
        <div className="mb-5 flex flex-wrap gap-2">
          {(
            [
              ["pages", "محتوى الصفحات والموقع"],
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
          <div className="grid gap-6 xl:grid-cols-[0.8fr_1.1fr_1fr]">
            {/* التنقل بين الصفحات */}
            <aside className="card self-start xl:sticky xl:top-32">
              <h2 className="mb-2 font-bold text-primary-950">الصفحات</h2>
              <p className="mb-3 text-[11px] leading-6 text-gray-500">
                اختاري الصفحة لتعديل نصوصها. كل حقل يُحفظ على حدة في قاعدة البيانات.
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
                {schema.label}{" "}
                <span className="text-xs font-normal text-gray-500">({schema.route})</span>
              </h2>
              <p className="mt-1 text-sm text-gray-600">{schema.description}</p>

              <div className="mt-4 space-y-3">
                {schema.fields.map((field) => (
                  <FieldEditor
                    key={`${page}-${field.key}`}
                    page={page}
                    field={field}
                    value={values[field.key] ?? field.defaultValue}
                    onSaved={(value) => handleSaved(field.key, value)}
                  />
                ))}
              </div>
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
                المعاينة تعرض القيم بعد الحفظ. كل بند يُنشر في المتجر بمجرد الضغط على
                «حفظ هذا البند».
              </p>
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
