"use client"

/**
 * المحرر المباشر (Live Editor) — تحرير نصوص المتجر من حقول منظّمة (بدون JSON)،
 * مع معاينة فورية على قياس الموبايل أو الكمبيوتر، وإدارة بانرات الأقسام.
 *
 * - كل حقل له زر حفظ مستقل يعرض حالته (جاري الحفظ / تم الحفظ / خطأ)، والحفظ
 *   يكتب فعلياً في Neon ويُبطل كاش المتجر.
 * - منتقي إيموجي سريع لكل حقل، وخيار عام لإخفاء الإيموجي من العرض دون مسحه.
 * - بحث فوري في كل نصوص الموقع وفلتر «المعدّلة فقط».
 * - الوصول محصور بالمديرة العامة عبر حارس المسارات.
 */

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { EmojiPicker } from "@/components/admin/EmojiPicker"
import { uploadImage } from "@/lib/api/client"
import { safeImageUrl } from "@/lib/security/urls"
import {
  EMOJI_VISIBILITY_FIELD,
  countCustomFields,
  getOrderedPageSchemas,
  getPageField,
  getPageSchema,
  getPageValues,
  PAGE_CONTENT_UPDATED_EVENT,
  resetPageField,
  savePageField,
  undoLastPageSave,
  type EditableField,
  type PageKey,
} from "@/lib/store/page-content"
import { hasEmoji } from "@/lib/store/emoji"
import { useActiveBrand } from "@/lib/brand/use-brand"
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
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)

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

  /** إدراج الإيموجي عند موضع المؤشر داخل الحقل (أو في النهاية إن لم يكن مركّزاً). */
  const insertEmoji = (emoji: string) => {
    const element = inputRef.current
    const focused = Boolean(element && document.activeElement === element)
    const start = focused ? (element?.selectionStart ?? draft.length) : draft.length
    const end = focused ? (element?.selectionEnd ?? draft.length) : draft.length
    handleChange(`${draft.slice(0, start)}${emoji}${draft.slice(end)}`)
    window.requestAnimationFrame(() => {
      if (!element) return
      element.focus()
      const position = start + emoji.length
      element.setSelectionRange(position, position)
    })
  }

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("حجم الصورة أكبر من 5 ميجابايت.")
      return
    }
    setUploading(true)
    setUploadError(null)
    const result = await uploadImage(file)
    setUploading(false)
    if (result.ok && result.url) handleChange(result.url)
    else setUploadError(result.error ?? "تعذّر رفع الصورة.")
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
        <label htmlFor={`field-${page}-${field.key}`} className="text-sm font-bold text-primary-900">
          {field.label}
        </label>
        <span className="text-[10px] text-gray-400">
          {field.multiline ? `${draft.length} حرفاً` : ""}
          {hasEmoji(draft) ? " — يحتوي إيموجي" : ""}
        </span>
      </div>
      {field.kind === "image" ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={draft}
              onChange={(event) => handleChange(event.target.value)}
              className="input-field min-w-48 flex-1"
              dir="ltr"
              placeholder="/images/… أو https://…"
            />
            <label className="cursor-pointer rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-800 hover:bg-primary-100">
              {uploading ? "جارٍ الرفع..." : "رفع صورة (حتى 5MB)"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                className="hidden"
                disabled={uploading}
                onChange={(event) => void handleImageUpload(event.target.files?.[0])}
              />
            </label>
          </div>
          {uploadError ? <p className="text-[11px] text-red-700">{uploadError}</p> : null}
          {safeImageUrl(draft) ? (
            <img
              src={safeImageUrl(draft)}
              alt="معاينة الصورة"
              className="h-32 w-full rounded-brand border border-gray-200 bg-primary-50 object-contain p-2"
            />
          ) : (
            <p className="text-[11px] text-gray-500">أدخلي رابط صورة صالحاً لرؤية المعاينة.</p>
          )}
        </div>
      ) : field.multiline ? (
        <textarea
          id={`field-${page}-${field.key}`}
          ref={(element) => {
            inputRef.current = element
          }}
          value={draft}
          onChange={(event) => handleChange(event.target.value)}
          className="input-field min-h-20"
          rows={3}
        />
      ) : (
        <input
          id={`field-${page}-${field.key}`}
          ref={(element) => {
            inputRef.current = element
          }}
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
        <EmojiPicker onPick={insertEmoji} />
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
  const [page, setPage] = useState<PageKey>("site")
  const [values, setValues] = useState<Record<string, string>>(() => getPageValues("site"))
  const [device, setDevice] = useState<PreviewDevice>("desktop")
  const [query, setQuery] = useState("")
  const [onlyModified, setOnlyModified] = useState(false)
  const [revision, setRevision] = useState(0)
  const [selectedField, setSelectedField] = useState<string | null>(null)
  const [previewMode, setPreviewMode] = useState<"iframe" | "list">("iframe")
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const [previewPath, setPreviewPath] = useState<string>("/")
  const [showEmojis, setShowEmojis] = useState(true)
  const [emojiStatus, setEmojiStatus] = useState<Status>({ state: "idle" })
  const [undoStatus, setUndoStatus] = useState<Status>({ state: "idle" })

  const orderedSchemas = useMemo(() => getOrderedPageSchemas(), [])
  const schema = useMemo(() => getPageSchema(page), [page])
  const { brand } = useActiveBrand()
  const activeBrand = brand ?? "mirad"

  useEffect(() => {
    setValues(getPageValues(page))
    setPreviewPath(schema.route || "/")
  }, [page, revision, brand, schema.route])

  useEffect(() => {
    setShowEmojis(getPageField("site", EMOJI_VISIBILITY_FIELD) !== "hide")
  }, [revision, brand])

  const toggleEmojis = async () => {
    const next = !showEmojis
    setShowEmojis(next)
    setEmojiStatus({ state: "saving", text: "جاري الحفظ..." })
    const result = await savePageField("site", EMOJI_VISIBILITY_FIELD, next ? "show" : "hide")
    setEmojiStatus(
      result.ok
        ? { state: "saved", text: next ? "الإيموجي ظاهر" : "الإيموجي مخفي من العرض" }
        : { state: "error", text: result.error ?? "تعذّر الحفظ." },
    )
    setRevision((current) => current + 1)
    try {
      iframeRef.current?.contentWindow?.location.reload()
    } catch {}
  }


  const jumpToField = (targetPage: PageKey, fieldKey: string) => {
    if (targetPage !== page) {
      setPage(targetPage)
    }
    setSelectedField(fieldKey)
    requestAnimationFrame(() => {
      const el = document.getElementById(`field-${targetPage}-${fieldKey}`)
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" })
        if ("focus" in el && typeof (el as HTMLElement).focus === "function") {
          ;(el as HTMLElement).focus({ preventScroll: true })
        }
      }
    })
  }

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      const data = event.data
      if (data && data.type === "mirad:route-change" && typeof data.path === "string") {
        setPreviewPath(data.path)
        return
      }
      if (data && data.type === "mirad:select-field" && data.page && data.field) {
        jumpToField(data.page as PageKey, String(data.field))
      }
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [page])

  const handleSaved = (targetPage: PageKey, field: string, value: string) => {
    if (targetPage === page) {
      setValues((current) => ({ ...current, [field]: value }))
    }
    setRevision((current) => current + 1)
  }

  const handleUndo = async () => {
    setUndoStatus({ state: "saving", text: "جارٍ التراجع..." })
    const result = await undoLastPageSave()
    if (result.ok) {
      setUndoStatus({ state: "saved", text: "تم التراجع عن آخر حفظ." })
      setRevision((current) => current + 1)
    } else {
      setUndoStatus({ state: "error", text: result.error ?? "تعذّر التراجع." })
    }
  }

  // أي تحديث محلي (من المزامنة أو من حقل آخر) يُحدّث القيم والنتائج.
  useEffect(() => {
    const bump = () => setRevision((current) => current + 1)
    window.addEventListener(PAGE_CONTENT_UPDATED_EVENT, bump)
    return () => window.removeEventListener(PAGE_CONTENT_UPDATED_EVENT, bump)
  }, [])

  const visibleFields = schema.fields.filter((field) => {
    if (field.key === EMOJI_VISIBILITY_FIELD) return false
    if (field.brands && !field.brands.includes(activeBrand)) return false
    if (!onlyModified) return true
    return (values[field.key] ?? field.defaultValue) !== field.defaultValue
  })

  const searchMatches = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return []
    const results: Array<{
      page: PageKey
      pageLabel: string
      field: EditableField
      value: string
    }> = []
    for (const entry of orderedSchemas) {
      const pageValues = getPageValues(entry.id)
      for (const field of entry.fields) {
        if (field.key === EMOJI_VISIBILITY_FIELD) continue
        if (field.brands && !field.brands.includes(activeBrand)) continue
        const value = pageValues[field.key] ?? field.defaultValue
        if (`${field.label} ${field.key} ${value}`.toLowerCase().includes(term)) {
          results.push({ page: entry.id, pageLabel: entry.label, field, value })
        }
      }
    }
    return results
    // revision وbrand يُعيدان الحساب بعد كل حفظ أو تبديل براند
  }, [query, orderedSchemas, revision, brand, activeBrand])

  const searching = query.trim().length > 0

  return (
    <main className="arabic">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-primary-950">المحرر المباشر</h1>
            <p className="mt-1 text-sm text-gray-600">
              عدّلي نصوص الموقع من الهيدر حتى الفوتر، أضيفي إيموجي بنقرة، واحفظي كل بند
              على حدة. كل الحفظ يُزامن مع قاعدة البيانات فوراً.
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
          <>
            {/* خيار إظهار الإيموجي العام */}
            <section className="card mb-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-primary-950">إظهار الإيموجي في العرض</h2>
                  <p className="mt-1 text-xs leading-6 text-gray-600">
                    عند الإخفاء يُعرض النص بدون إيموجي فقط، وتبقى كل الرموز محفوظة في
                    قاعدة البيانات كما هي دون مسح.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusLine status={emojiStatus} />
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-primary-900">
                    <input
                      type="checkbox"
                      checked={showEmojis}
                      onChange={() => void toggleEmojis()}
                      className="h-4 w-4"
                    />
                    {showEmojis ? "ظاهر" : "مخفي"}
                  </label>
                </div>
              </div>
            </section>

            {/* البحث والفلترة */}
            <section className="card mb-5">
              <div className="flex flex-wrap items-end gap-3">
                <label className="block flex-1 text-sm">
                  <span className="mb-1 block text-xs font-medium text-gray-600">
                    بحث سريع في كل نصوص الموقع
                  </span>
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className="input-field"
                    placeholder="مثال: الشحن، الفوتر، إيموجي، navHome…"
                  />
                </label>
                <label className="flex items-center gap-2 pb-2 text-sm">
                  <input
                    type="checkbox"
                    checked={onlyModified}
                    onChange={(event) => setOnlyModified(event.target.checked)}
                    className="h-4 w-4"
                  />
                  المعدّلة فقط
                </label>
                {searching || onlyModified ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("")
                      setOnlyModified(false)
                    }}
                    className="pb-1 text-xs font-bold text-primary-700 hover:underline"
                  >
                    مسح الفلاتر
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void handleUndo()}
                  disabled={undoStatus.state === "saving"}
                  className="pb-1 text-xs font-bold text-primary-700 hover:underline disabled:opacity-50"
                >
                  تراجع عن آخر حفظ
                </button>
                <StatusLine status={undoStatus} />
              </div>
            </section>

            <div className="grid gap-6 xl:grid-cols-[0.8fr_1.1fr_1fr]">
              {/* التنقل بين الصفحات */}
              <aside className="card self-start xl:sticky xl:top-32">
                <h2 className="mb-2 font-bold text-primary-950">الصفحات</h2>
                <p className="mb-3 text-[11px] leading-6 text-gray-500">
                  مرتبة كما يظهر الموقع من أعلى لأسفل. كل حقل يُحفظ على حدة.
                </p>
                <nav className="space-y-1.5" aria-label="صفحات المحرر">
                  {orderedSchemas.map((entry) => {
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

              {/* حقول التحرير أو نتائج البحث */}
              <section className="card">
                {searching ? (
                  <>
                    <h2 className="font-bold text-primary-950">
                      نتائج البحث{" "}
                      <span className="text-xs font-normal text-gray-500">
                        ({searchMatches.length})
                      </span>
                    </h2>
                    {searchMatches.length === 0 ? (
                      <p className="mt-4 rounded-brand border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
                        لا توجد نصوص مطابقة. جرّبي كلمة أقصر.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {searchMatches.map((match) => (
                          <div key={`${match.page}-${match.field.key}`}>
                            <div className="mb-1 flex items-center gap-2 text-[11px] font-bold text-gray-500">
                              <span className="rounded-full bg-primary-100 px-2 py-0.5 text-primary-800">
                                {match.pageLabel}
                              </span>
                              <span>{match.field.label}</span>
                            </div>
                            <FieldEditor
                              page={match.page}
                              field={match.field}
                              value={match.value}
                              onSaved={(value) => handleSaved(match.page, match.field.key, value)}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <h2 className="font-bold text-primary-950">
                      {schema.label}{" "}
                      <span className="text-xs font-normal text-gray-500">({schema.route})</span>
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">{schema.description}</p>

                    <div className="mt-4 space-y-3">
                      {visibleFields.length === 0 ? (
                        <p className="rounded-brand border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
                          لا توجد حقول معدّلة في هذه الصفحة بعد.
                        </p>
                      ) : (
                        visibleFields.map((field, index) => {
                          const showGroup =
                            field.group &&
                            (index === 0 || visibleFields[index - 1].group !== field.group)
                          return (
                            <div key={`${page}-${field.key}`}>
                              {showGroup ? (
                                <h3 className="mb-2 mt-4 border-b border-gray-100 pb-1 text-xs font-bold text-accent-700">
                                  {field.group}
                                </h3>
                              ) : null}
                              <FieldEditor
                                page={page}
                                field={field}
                                value={values[field.key] ?? field.defaultValue}
                                onSaved={(value) => handleSaved(page, field.key, value)}
                              />
                            </div>
                          )
                        })
                      )}
                    </div>
                  </>
                )}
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
                      {schema.fields
                        .filter((field) => field.key !== EMOJI_VISIBILITY_FIELD)
                        .map((field) => {
                          const value = values[field.key] ?? ""
                          if (field.role === "eyebrow") {
                            return (
                              <p
    key={field.key}
    role="button"
    tabIndex={0}
    onClick={() => jumpToField(page, field.key)}
    onKeyDown={(e) => e.key === "Enter" && jumpToField(page, field.key)}
    title="اضغطي لتعديل هذا النص"
    className={`cursor-pointer rounded-brand px-1.5 py-0.5 text-[11px] font-bold text-accent-700 transition ${selectedField === field.key ? "ring-2 ring-primary-500 bg-primary-50/60" : "hover:bg-primary-50/40"}`}
  >
                                {value}
                              </p>
                            )
                          }
                          if (field.role === "title") {
                            return (
                              <h3
    key={field.key}
    role="button"
    tabIndex={0}
    onClick={() => jumpToField(page, field.key)}
    onKeyDown={(e) => e.key === "Enter" && jumpToField(page, field.key)}
    title="اضغطي لتعديل هذا العنوان"
    className={`cursor-pointer rounded-brand px-1.5 py-0.5 text-lg font-bold leading-7 text-primary-950 transition ${selectedField === field.key ? "ring-2 ring-primary-500 bg-primary-50/60" : "hover:bg-primary-50/40"}`}
  >
                                {value}
                              </h3>
                            )
                          }
                          return (
                            <p
    key={field.key}
    role="button"
    tabIndex={0}
    onClick={() => jumpToField(page, field.key)}
    onKeyDown={(e) => e.key === "Enter" && jumpToField(page, field.key)}
    title="اضغطي لتعديل هذا النص"
    className={`cursor-pointer rounded-brand px-1.5 py-0.5 whitespace-pre-line text-xs leading-6 text-gray-600 transition ${selectedField === field.key ? "ring-2 ring-primary-500 bg-primary-50/60" : "hover:bg-primary-50/40"}`}
  >
                              {value}
                            </p>
                          )
                        })}
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-[11px] leading-6 text-gray-500">
                  المعاينة تعرض القيم بعد الحفظ. إخفاء الإيموجي يؤثر على العرض في المتجر
                  فقط، ولا يحذف ما حفظته في قاعدة البيانات.
                </p>
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
