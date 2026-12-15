"use client"

/**
 * متابعة العميلات لمدة 4 أسابيع — للبراند النشط فقط:
 * - سجل لكل عميلة مرتبط برقم هاتف مطبّع (تجمع التجديدات لنفس العميلة).
 * - حالة كل أسبوع: تمت المتابعة / لم تتم بعد، مع عداد X من 4.
 * - بطاقة شكر ورسالة ختامية جاهزة مع نسخ وواتساب وتسجيل الإرسال.
 */

import { useCallback, useEffect, useState } from "react"
import { getJson, postJsonResult } from "@/lib/api/client"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { readStoreContent, toWhatsAppDigits } from "@/lib/store/settings"
import { getPageField } from "@/lib/store/page-content"
import { renderMessageTemplate } from "@/lib/store/message-templates"
import {
  PROGRAM_TYPES,
  buildClosingMessage,
  customerWhatsAppDigits,
  normalizeFollowupPhone,
  renewalLabel,
  rowToFollowup,
  recordToPayload,
  weeksCompleted,
  type FollowupRecord,
  type FollowupRow,
} from "@/lib/admin/followups"

const EMPTY_FORM = {
  name: "",
  phone: "",
  type: PROGRAM_TYPES[0] as string,
  programName: "",
}

function copyText(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    return navigator.clipboard
      .writeText(value)
      .then(() => true)
      .catch(() => fallbackCopy(value))
  }
  return Promise.resolve(fallbackCopy(value))
}

function fallbackCopy(value: string): boolean {
  try {
    const area = document.createElement("textarea")
    area.value = value
    area.style.position = "fixed"
    area.style.opacity = "0"
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand("copy")
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

function exportFollowupsCsv(records: FollowupRecord[]) {
  const header = [
    "الاسم",
    "الهاتف",
    "البرنامج",
    "التجديد",
    "الأسابيع المكتملة",
    "رسالة الختام",
    "تاريخ آخر تحديث",
  ]
  const lines = records.map((record) =>
    [
      record.customer_name,
      record.phone,
      record.program_name || record.program_type,
      renewalLabel(record.renewal_count),
      `${weeksCompleted(record)} من 4`,
      record.closing_sent ? "أُرسلت" : "لم تُرسل",
      record.updated_at ?? "",
    ]
      .map((value) => `"${String(value).replace(/"/g, '""')}"`)
      .join(","),
  )
  // BOM حتى يفتح Excel العربية بشكل صحيح.
  const csv = `\uFEFF${[header.join(","), ...lines].join("\r\n")}`
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = `followups-${new Date().toISOString().slice(0, 10)}.csv`
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function AdminFollowupsPage() {
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"
  const brandName = BRANDS[activeBrand].nameAr

  const [records, setRecords] = useState<FollowupRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await getJson<{ followups?: FollowupRow[] }>(
      `/api/admin/followups?brand=${activeBrand}`,
    )
    setLoading(false)
    if (!result.ok || !result.data) {
      setError(
        "تعذّر تحميل سجل المتابعة. تأكدي من إنشاء الجدول عبر npm run db:init ومن اتصالك.",
      )
      return
    }
    setRecords((result.data.followups ?? []).map(rowToFollowup))
  }, [activeBrand])

  useEffect(() => {
    void load()
  }, [load])

  const persist = async (record: FollowupRecord, successText: string): Promise<boolean> => {
    setBusy(record.phone_normalized)
    setError(null)
    const result = await postJsonResult<{ followup?: FollowupRow; error?: string }>(
      "/api/admin/followups",
      { brand: activeBrand, record: recordToPayload(record) },
    )
    setBusy(null)
    if (!result.ok || !result.data?.followup) {
      setError(result.data?.error ?? "تعذّر حفظ التعديل. حاولي مرة أخرى.")
      return false
    }
    const saved = rowToFollowup(result.data.followup)
    setRecords((current) => [
      saved,
      ...current.filter((entry) => entry.phone_normalized !== saved.phone_normalized),
    ])
    setNotice(successText)
    return true
  }

  const handleAdd = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = form.name.trim()
    const phone = form.phone.trim()
    const normalized = normalizeFollowupPhone(phone)
    if (!name) {
      setError("اكتبي اسم العميلة.")
      return
    }
    if (normalized.length < 10) {
      setError("اكتبي رقم هاتف صحيح (10 أرقام على الأقل).")
      return
    }
    if (records.some((record) => record.phone_normalized === normalized)) {
      setError("هذه العميلة موجودة بالفعل في السجل — استخدمي زر التجديد داخل بطاقتها.")
      return
    }
    setSaving(true)
    const ok = await persist(
      {
        id: null,
        brand_id: activeBrand,
        phone,
        phone_normalized: normalized,
        customer_name: name,
        program_type: form.type,
        program_name: form.programName.trim(),
        renewal_count: 1,
        weeks: [false, false, false, false],
        closing_sent: false,
        closing_sent_at: null,
        form_received: false,
        inbody_received: false,
        weekly_notes: {},
        history: [],
      },
      "أُضيفت العميلة إلى سجل المتابعة.",
    )
    setSaving(false)
    if (ok) setForm(EMPTY_FORM)
  }

  const toggleWeek = async (record: FollowupRecord, index: number) => {
    const weeks = [...record.weeks] as FollowupRecord["weeks"]
    weeks[index] = !weeks[index]
    await persist(
      { ...record, weeks },
      weeks.every(Boolean)
        ? "اكتملت الأسابيع الأربعة — بطاقة الشكر جاهزة."
        : `تم تحديث الأسبوع ${index + 1}.`,
    )
  }

  const completeProgram = (record: FollowupRecord) =>
    persist(
      { ...record, weeks: [true, true, true, true] },
      "تم إتمام البرنامج — بطاقة الشكر جاهزة للإرسال.",
    )

  const renew = (record: FollowupRecord) =>
    persist(
      {
        ...record,
        renewal_count: record.renewal_count + 1,
        weeks: [false, false, false, false],
        closing_sent: false,
        closing_sent_at: null,
        history: [
          ...record.history,
          {
            renewal: record.renewal_count,
            weeks: weeksCompleted(record),
            completedAt: new Date().toISOString(),
            closingSent: record.closing_sent,
          },
        ].slice(-20),
      },
      `بدأت ${renewalLabel(record.renewal_count + 1)} لنفس العميلة.`,
    )

  const markSent = (record: FollowupRecord) =>
    persist(
      { ...record, closing_sent: true, closing_sent_at: new Date().toISOString() },
      "تم تسجيل إرسال رسالة الختام.",
    )

  const handleCopy = async (record: FollowupRecord) => {
    const ok = await copyText(buildClosingMessage(record.customer_name))
    if (!ok) {
      setError("تعذّر النسخ تلقائياً — يمكنك تحديد النص ونسخه يدوياً.")
      return
    }
    setCopied(record.phone_normalized)
    window.setTimeout(() => setCopied(null), 2000)
  }

  const handleWhatsApp = (record: FollowupRecord) => {
    const target =
      customerWhatsAppDigits(record.phone) ??
      toWhatsAppDigits(readStoreContent().whatsappNumber)
    const url = `https://wa.me/${target}?text=${encodeURIComponent(
      buildClosingMessage(record.customer_name),
    )}`
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const sendTemplate = (
    record: FollowupRecord,
    field: "weeklyFollowup" | "renewalReminder",
    week?: number,
  ) => {
    const template = getPageField("whatsapp", field)
    const message = renderMessageTemplate(template, {
      "اسم_العميلة": record.customer_name,
      "البرنامج": record.program_name || record.program_type,
      "رقم_الطلب": "",
      "رقم_الأسبوع": week ? String(week) : "",
    })
    const target =
      customerWhatsAppDigits(record.phone) ??
      toWhatsAppDigits(readStoreContent().whatsappNumber)
    window.open(
      `https://wa.me/${target}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    )
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">متابعة العميلات — 4 أسابيع</h1>
            <p className="mt-1 text-sm text-gray-600">
              سجل متابعة لكل عميلة مرتبط برقم هاتفها، مع حالة الأسابيع الأربعة وبطاقة الشكر
              الختامية.
            </p>
          </div>
          <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800">
            البراند: {brandName}
          </span>
        </header>

        {error ? (
          <div className="mb-4 rounded-brand border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="mb-4 rounded-brand border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800" role="status">
            {notice}
          </div>
        ) : null}

        {/* إضافة عميلة */}
        <section className="card mb-6">
          <h2 className="font-bold text-primary-950">إضافة عميلة إلى السجل</h2>
          <p className="mt-1 text-xs text-gray-500">
            يُطبّع رقم الهاتف تلقائياً لتجميع التجديدات والمتابعات لنفس العميلة.
          </p>
          <form onSubmit={(event) => void handleAdd(event)} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">اسم العميلة</span>
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className="input-field"
                placeholder="اسم العميلة"
                required
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">رقم الهاتف</span>
              <input
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                className="input-field numeric"
                dir="ltr"
                placeholder="01xxxxxxxxx"
                required
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">نوع الاشتراك</span>
              <select
                value={form.type}
                onChange={(event) => setForm({ ...form, type: event.target.value })}
                className="input-field"
              >
                {PROGRAM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-medium text-gray-600">
                اسم البرنامج / الباكدج (اختياري)
              </span>
              <input
                value={form.programName}
                onChange={(event) => setForm({ ...form, programName: event.target.value })}
                className="input-field"
                placeholder="مثال: برنامج التغذية"
              />
            </label>
            <div className="sm:col-span-2 lg:col-span-4">
              <button type="submit" disabled={saving} className="btn-primary px-6 disabled:opacity-50">
                {saving ? "جارٍ الحفظ..." : "إضافة إلى السجل"}
              </button>
            </div>
          </form>
        </section>

        {/* السجل */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-primary-950">السجل ({records.length})</h2>
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-brand border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              تحديث السجل
            </button>
            <button
              type="button"
              onClick={() => exportFollowupsCsv(records)}
              className="rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-800 hover:bg-primary-100"
            >
              تصدير CSV
            </button>
          </div>

          {loading ? (
            <p className="card text-center text-sm text-gray-500">جارٍ تحميل السجل…</p>
          ) : records.length === 0 ? (
            <p className="rounded-brand border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
              لا توجد عميلات في السجل بعد. أضيفي أول عميلة من النموذج أعلاه.
            </p>
          ) : (
            records.map((record) => {
              const completed = weeksCompleted(record)
              const readyForClosing = completed === 4
              const isBusy = busy === record.phone_normalized
              return (
                <article
                  key={record.phone_normalized}
                  className="rounded-brand border border-primary-200 bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-primary-950">
                        {record.customer_name}
                      </h3>
                      <p className="numeric mt-0.5 text-xs text-gray-500" dir="ltr">
                        {record.phone}
                      </p>
                      <p className="mt-1 text-xs text-gray-600">
                        {record.program_type}
                        {record.program_name ? ` — ${record.program_name}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-primary-100 px-2.5 py-1 text-[11px] font-bold text-primary-800">
                        {renewalLabel(record.renewal_count)}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                          record.closing_sent
                            ? "border-green-200 bg-green-50 text-green-800"
                            : "border-amber-200 bg-amber-50 text-amber-900"
                        }`}
                      >
                        {record.closing_sent ? "تم إرسال رسالة الختام" : "لم تُرسل بعد"}
                      </span>
                      {completed === 2 && !readyForClosing ? (
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-800">
                          منتصف المدة
                        </span>
                      ) : null}
                      {completed === 3 ? (
                        <span className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-[11px] font-bold text-primary-800">
                          قرب النهاية
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-primary-900">
                      {completed} من 4 أسابيع
                    </span>
                    <div className="h-1.5 w-40 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-primary-600 transition-all"
                        style={{ width: `${(completed / 4) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {record.weeks.map((done, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => void toggleWeek(record, index)}
                        disabled={isBusy}
                        className={`rounded-brand border px-3 py-2 text-right text-xs transition-colors disabled:opacity-50 ${
                          done
                            ? "border-primary-300 bg-primary-50 text-primary-900"
                            : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                        }`}
                        aria-pressed={done}
                      >
                        <span className="block font-bold">الأسبوع {index + 1}</span>
                        <span className="mt-0.5 block text-[11px]">
                          {done ? "تمت المتابعة" : "لم تتم بعد"}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void persist(
                          { ...record, form_received: !record.form_received },
                          record.form_received
                            ? "تم إلغاء تعليم استلام Google Form."
                            : "تم تعليم استلام Google Form.",
                        )
                      }
                      disabled={isBusy}
                      className={`rounded-brand border px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${
                        record.form_received
                          ? "border-green-200 bg-green-50 text-green-800"
                          : "border-amber-200 bg-amber-50 text-amber-900"
                      }`}
                    >
                      Google Form: {record.form_received ? "تم الاستلام" : "لم يُستلم"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void persist(
                          { ...record, inbody_received: !record.inbody_received },
                          record.inbody_received
                            ? "تم إلغاء تعليم استلام InBody."
                            : "تم تعليم استلام InBody.",
                        )
                      }
                      disabled={isBusy}
                      className={`rounded-brand border px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${
                        record.inbody_received
                          ? "border-green-200 bg-green-50 text-green-800"
                          : "border-amber-200 bg-amber-50 text-amber-900"
                      }`}
                    >
                      InBody: {record.inbody_received ? "تم الاستلام" : "لم يُستلم"}
                    </button>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((weekNumber) => {
                      const key = String(weekNumber)
                      const savedNote = record.weekly_notes[key] ?? ""
                      return (
                        <label key={key} className="block text-[11px]">
                          <span className="mb-0.5 block font-bold text-gray-500">
                            ملاحظة الأسبوع {weekNumber}
                          </span>
                          <input
                            defaultValue={savedNote}
                            key={`${record.phone_normalized}-${weekNumber}-${savedNote}`}
                            onBlur={(event) => {
                              const value = event.target.value
                              if (value === savedNote) return
                              void persist(
                                {
                                  ...record,
                                  weekly_notes: { ...record.weekly_notes, [key]: value },
                                },
                                `تم حفظ ملاحظة الأسبوع ${weekNumber}.`,
                              )
                            }}
                            className="input-field py-1"
                            placeholder="ملاحظة مختصرة"
                          />
                        </label>
                      )
                    })}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void completeProgram(record)}
                      disabled={isBusy || readyForClosing}
                      className="rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-800 hover:bg-primary-100 disabled:opacity-50"
                    >
                      إتمام البرنامج
                    </button>
                    <button
                      type="button"
                      onClick={() => void renew(record)}
                      disabled={isBusy}
                      className="rounded-brand border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      تجديد لـ 4 أسابيع
                    </button>
                    {[1, 2, 3, 4].map((week) => (
                      <button
                        key={week}
                        type="button"
                        onClick={() => sendTemplate(record, "weeklyFollowup", week)}
                        className="rounded-brand border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-[11px] font-medium text-teal-800 hover:bg-teal-100"
                      >
                        رسالة الأسبوع {week}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => sendTemplate(record, "renewalReminder")}
                      className="rounded-brand border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-[11px] font-medium text-teal-800 hover:bg-teal-100"
                    >
                      تذكير التجديد
                    </button>
                    {isBusy ? <span className="py-1 text-[11px] text-gray-500">جارٍ الحفظ...</span> : null}
                  </div>

                  {record.history.length > 0 ? (
                    <p className="mt-2 text-[11px] leading-6 text-gray-500">
                      <span className="font-bold text-gray-700">الدورات السابقة: </span>
                      {record.history
                        .map(
                          (entry) =>
                            `دورة ${entry.renewal}: ${entry.weeks} من 4${
                              entry.closingSent ? " - أُرسلت الختام" : ""
                            }`,
                        )
                        .join(" | ")}
                    </p>
                  ) : null}

                  {readyForClosing ? (
                    <div className="mt-4 rounded-brand border border-accent-300 bg-accent-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-primary-950">
                          بطاقة الشكر والرسالة الختامية
                        </h4>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                            record.closing_sent
                              ? "border-green-200 bg-green-50 text-green-800"
                              : "border-amber-200 bg-amber-50 text-amber-900"
                          }`}
                        >
                          {record.closing_sent ? "تم الإرسال" : "جاهزة للإرسال"}
                        </span>
                      </div>
                      <textarea
                        readOnly
                        value={buildClosingMessage(record.customer_name)}
                        className="input-field mt-3 min-h-52 text-xs leading-6"
                        aria-label="الرسالة الختامية"
                      />
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy(record)}
                          className="rounded-brand bg-primary-800 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700"
                        >
                          {copied === record.phone_normalized ? "تم النسخ" : "نسخ الرسالة"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleWhatsApp(record)}
                          className="rounded-brand border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
                        >
                          إرسال عبر واتساب
                        </button>
                        <button
                          type="button"
                          onClick={() => void markSent(record)}
                          disabled={isBusy || record.closing_sent}
                          className="rounded-brand border border-gray-200 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                          {record.closing_sent ? "تم الإرسال" : "تم الإرسال"}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </article>
              )
            })
          )}
        </section>
      </div>
    </main>
  )
}
