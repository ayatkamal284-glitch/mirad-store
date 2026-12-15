"use client"

/**
 * إدارة بانرات الأقسام — نظام موحّد لكل قسم:
 * من 1 إلى 10 صور، تقليب تلقائي اختياري، ومدة بالثواني (1–30).
 *
 * كل بند له زر حفظ مستقل يعرض حالته (جاري الحفظ / تم الحفظ / خطأ)، والحفظ
 * يكتب فعلياً في Neon عبر /api/admin/banners الذي يُبطل كاش المتجر.
 */

import { useEffect, useState } from "react"
import { uploadImage } from "@/lib/api/client"
import { SectionBanner } from "@/components/storefront/SectionBanner"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { BRANDS } from "@/lib/brand/brand"
import { safeImageUrl } from "@/lib/security/urls"
import {
  BANNER_SLOTS,
  BANNERS_UPDATED_EVENT,
  MAX_BANNER_SLIDES,
  MAX_BANNER_SECONDS,
  MIN_BANNER_SECONDS,
  getBannerConfig,
  persistBannerConfig,
  readBanners,
  slotLabel,
  type BannerConfig,
  type BannerSlide,
  type BannerSlot,
} from "@/lib/store/banners"

const EMPTY_CONFIG: BannerConfig = { slides: [], durationSeconds: 5, autoPlay: true }
const EMPTY_DRAFT = { image_url: "", title: "", subtitle: "", link_url: "", alt: "" }

type SaveState = "idle" | "saving" | "saved" | "error"
type Status = { state: SaveState; text?: string }

function SaveStatus({ status }: { status?: Status }) {
  if (!status || status.state === "idle") return null
  const tone =
    status.state === "saved"
      ? "text-green-700"
      : status.state === "error"
        ? "text-red-700"
        : "text-gray-500"
  const fallback =
    status.state === "saving" ? "جاري الحفظ..." : status.state === "saved" ? "تم الحفظ" : "تعذّر الحفظ"
  return (
    <span className={`text-[11px] font-bold ${tone}`} role="status">
      {status.text ?? fallback}
    </span>
  )
}

function SaveButton({
  onClick,
  status,
  label = "حفظ",
  disabled = false,
}: {
  onClick: () => void
  status?: Status
  label?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || status?.state === "saving"}
      className="btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
    >
      {status?.state === "saving" ? "جاري الحفظ..." : label}
    </button>
  )
}

export function BannerManager() {
  const [slot, setSlot] = useState<BannerSlot>("home")
  const [config, setConfig] = useState<BannerConfig>(EMPTY_CONFIG)
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [statuses, setStatuses] = useState<Record<string, Status>>({})
  const [uploading, setUploading] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const { brand } = useActiveBrand()
  const fallbackImage = BRANDS[brand ?? "mirad"].logoUrl

  useEffect(() => {
    const sync = () => setConfig(getBannerConfig(slot))
    sync()
    setStatuses({})
    window.addEventListener(BANNERS_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(BANNERS_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [slot, brand])

  const setStatus = (key: string, status: Status) =>
    setStatuses((current) => ({ ...current, [key]: status }))

  const persist = async (key: string, next: BannerConfig): Promise<boolean> => {
    setStatus(key, { state: "saving", text: "جاري الحفظ..." })
    const result = await persistBannerConfig(slot, next)
    setConfig(result.config)
    setStatus(
      key,
      result.ok
        ? { state: "saved", text: "تم الحفظ في المتجر" }
        : { state: "error", text: result.error ?? "تعذّر الحفظ." },
    )
    return result.ok
  }

  const selectSlot = (next: BannerSlot) => {
    setSlot(next)
    setDraft(EMPTY_DRAFT)
    setStatuses({})
    setUploadError(null)
    setConfig(getBannerConfig(next))
  }

  const patchSlide = (id: string, patch: Partial<BannerSlide>) => {
    setConfig((current) => ({
      ...current,
      slides: current.slides.map((slide) =>
        slide.id === id ? { ...slide, ...patch } : slide,
      ),
    }))
    setStatus(id, { state: "idle" })
  }

  const handleUpload = async (key: string, file: File | undefined, onUrl: (url: string) => void) => {
    if (!file) return
    setUploading(key)
    setUploadError(null)
    const result = await uploadImage(file)
    setUploading(null)
    if (result.ok && result.url) onUrl(result.url)
    else setUploadError(result.error ?? "تعذّر رفع الصورة.")
  }

  const handleAdd = async () => {
    if (config.slides.length >= MAX_BANNER_SLIDES) {
      setStatus("add", {
        state: "error",
        text: `الحد الأقصى ${MAX_BANNER_SLIDES} صور. احذفي صورة لإضافة أخرى.`,
      })
      return
    }
    if (!draft.image_url.trim()) {
      setStatus("add", { state: "error", text: "أدخلي رابط صورة أو ارفعي صورة أولاً." })
      return
    }
    const slide: BannerSlide = {
      id: `slide-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      image_url: draft.image_url.trim(),
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim(),
      link_url: draft.link_url.trim(),
      alt: draft.alt.trim() || "بانر مِيرَاد",
      isActive: true,
    }
    const ok = await persist("add", { ...config, slides: [...config.slides, slide] })
    if (ok) setDraft(EMPTY_DRAFT)
  }

  const handleRemove = async (id: string) => {
    await persist("list", { ...config, slides: config.slides.filter((slide) => slide.id !== id) })
  }

  const handleToggle = async (id: string) => {
    const next = {
      ...config,
      slides: config.slides.map((slide) =>
        slide.id === id ? { ...slide, isActive: !slide.isActive } : slide,
      ),
    }
    setConfig(next)
    await persist("list", next)
  }

  const handleMove = async (id: string, direction: -1 | 1) => {
    const index = config.slides.findIndex((slide) => slide.id === id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= config.slides.length) return
    const slides = [...config.slides]
    const [slide] = slides.splice(index, 1)
    slides.splice(target, 0, slide)
    await persist("list", { ...config, slides })
  }

  const handleSettings = async () => {
    await persist("settings", {
      ...config,
      durationSeconds: Math.max(
        MIN_BANNER_SECONDS,
        Math.min(MAX_BANNER_SECONDS, Math.round(config.durationSeconds) || 5),
      ),
    })
  }

  const remaining = MAX_BANNER_SLIDES - config.slides.length
  const activeCount = config.slides.filter((slide) => slide.isActive).length

  return (
    <div className="arabic">
      {/* اختيار القسم */}
      <div className="card mb-5">
        <h2 className="mb-1 font-bold text-primary-950">بانرات الأقسام</h2>
        <p className="mb-3 text-sm text-gray-600">
          نظام موحّد لكل بانر: حتى {MAX_BANNER_SLIDES} صور، تقليب تلقائي، ومدة بالثواني.
          اختاري القسم ثم أضيفي الصور ورتّبيها.
        </p>
        <div className="flex flex-wrap gap-2">
          {BANNER_SLOTS.map((entry) => {
            const count = readBanners()[entry.id].slides.length
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => selectSlot(entry.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                  slot === entry.id
                    ? "border-primary-700 bg-primary-700 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
                aria-pressed={slot === entry.id}
              >
                {entry.label}
                {count > 0 ? ` (${count})` : ""}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          {/* إعدادات التقليب */}
          <section className="card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-primary-950">إعدادات التقليب</h3>
              <SaveStatus status={statuses.settings} />
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">
                  مدة التقليب (ثوانٍ)
                </span>
                <input
                  type="number"
                  min={MIN_BANNER_SECONDS}
                  max={MAX_BANNER_SECONDS}
                  value={config.durationSeconds}
                  onChange={(event) =>
                    setConfig((current) => ({
                      ...current,
                      durationSeconds: Number(event.target.value),
                    }))
                  }
                  className="input-field max-w-28"
                />
              </label>
              <label className="flex items-center gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={config.autoPlay}
                  onChange={(event) =>
                    setConfig((current) => ({ ...current, autoPlay: event.target.checked }))
                  }
                  className="h-4 w-4"
                />
                تقليب تلقائي (Slider)
              </label>
              <div className="pb-1">
                <SaveButton onClick={() => void handleSettings()} status={statuses.settings} label="حفظ الإعدادات" />
              </div>
              <span className="pb-2 text-xs text-gray-500">
                {config.slides.length} / {MAX_BANNER_SLIDES} صور — النشطة: {activeCount}
              </span>
            </div>
          </section>

          {/* إضافة صورة */}
          <section className="card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-primary-950">إضافة صورة إلى بانر «{slotLabel(slot)}»</h3>
              <SaveStatus status={statuses.add} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-gray-600">رابط الصورة *</span>
                <input
                  value={draft.image_url}
                  onChange={(event) => setDraft({ ...draft, image_url: event.target.value })}
                  className="input-field"
                  dir="ltr"
                  placeholder="/images/mirad/sidr.jpg أو https://…"
                />
              </label>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <label className="cursor-pointer rounded-brand border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-800 hover:bg-primary-100">
                  {uploading === "draft" ? "جارٍ الرفع…" : "رفع صورة (حتى 5MB)"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    className="hidden"
                    disabled={uploading === "draft"}
                    onChange={(event) =>
                      void handleUpload("draft", event.target.files?.[0], (url) =>
                        setDraft((current) => ({ ...current, image_url: url })),
                      )
                    }
                  />
                </label>
                {draft.image_url ? (
                  <img
                    src={safeImageUrl(draft.image_url) || fallbackImage}
                    alt="معاينة البانر"
                    className="h-16 w-24 rounded-brand border border-gray-200 object-cover"
                  />
                ) : null}
                {uploadError ? <span className="text-xs text-red-700">{uploadError}</span> : null}
              </div>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">العنوان (اختياري)</span>
                <input
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  className="input-field"
                  placeholder="عرض الموسم"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">وصف مختصر (اختياري)</span>
                <input
                  value={draft.subtitle}
                  onChange={(event) => setDraft({ ...draft, subtitle: event.target.value })}
                  className="input-field"
                  placeholder="خصم حتى 30%"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">رابط التوجيه (اختياري)</span>
                <input
                  value={draft.link_url}
                  onChange={(event) => setDraft({ ...draft, link_url: event.target.value })}
                  className="input-field"
                  dir="ltr"
                  placeholder="/products/"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-gray-600">نص بديل للصورة (Alt)</span>
                <input
                  value={draft.alt}
                  onChange={(event) => setDraft({ ...draft, alt: event.target.value })}
                  className="input-field"
                  placeholder="صورة أعشاب مِيرَاد"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => void handleAdd()}
              disabled={remaining <= 0 || statuses.add?.state === "saving"}
              className="btn-primary mt-4 disabled:opacity-50"
            >
              {remaining > 0 ? `إضافة الصورة (${remaining} متاحة)` : "الحد الأقصى مكتمل"}
            </button>
          </section>

          {/* الصور الحالية */}
          <section className="card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-primary-950">صور البانر الحالية</h3>
              <SaveStatus status={statuses.list} />
            </div>
            {config.slides.length === 0 ? (
              <p className="rounded-brand border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
                لا توجد صور لهذا القسم بعد. أضيفي صورة واحدة على الأقل ليظهر البانر في المتجر.
              </p>
            ) : (
              <ol className="space-y-3">
                {config.slides.map((slide, index) => (
                  <li key={slide.id} className="rounded-brand border border-gray-100 p-3">
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="space-y-1">
                        <img
                          src={safeImageUrl(slide.image_url) || fallbackImage}
                          alt={slide.alt}
                          className="h-20 w-28 rounded-brand border border-gray-100 object-cover"
                        />
                        <label className="block cursor-pointer rounded-brand border border-primary-200 bg-primary-50 px-2 py-1 text-center text-[11px] font-bold text-primary-800 hover:bg-primary-100">
                          {uploading === slide.id ? "جارٍ الرفع…" : "رفع صورة البنر الجديدة"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                            className="hidden"
                            disabled={uploading === slide.id}
                            onChange={(event) =>
                              void handleUpload(slide.id, event.target.files?.[0], (url) =>
                                patchSlide(slide.id, { image_url: url }),
                              )
                            }
                          />
                        </label>
                      </div>
                      <div className="min-w-48 flex-1">
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-gray-500">
                            صورة {index + 1} {slide.isActive ? "— ظاهرة" : "— معطّلة"}
                          </span>
                          <label className="flex items-center gap-1.5 text-[11px] text-gray-600">
                            <input
                              type="checkbox"
                              checked={slide.isActive}
                              onChange={() => void handleToggle(slide.id)}
                              className="h-3.5 w-3.5"
                            />
                            تفعيل الظهور
                          </label>
                        </div>
                        <label className="mb-2 block text-xs">
                          <span className="mb-0.5 block text-gray-500">رابط الصورة</span>
                          <input
                            value={slide.image_url}
                            onChange={(event) => patchSlide(slide.id, { image_url: event.target.value })}
                            className="input-field py-1"
                            dir="ltr"
                          />
                        </label>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <label className="block text-xs">
                            <span className="mb-0.5 block text-gray-500">العنوان</span>
                            <input
                              value={slide.title}
                              onChange={(event) => patchSlide(slide.id, { title: event.target.value })}
                              className="input-field py-1"
                            />
                          </label>
                          <label className="block text-xs">
                            <span className="mb-0.5 block text-gray-500">الوصف</span>
                            <input
                              value={slide.subtitle}
                              onChange={(event) => patchSlide(slide.id, { subtitle: event.target.value })}
                              className="input-field py-1"
                            />
                          </label>
                          <label className="block text-xs">
                            <span className="mb-0.5 block text-gray-500">رابط التوجيه</span>
                            <input
                              value={slide.link_url}
                              onChange={(event) => patchSlide(slide.id, { link_url: event.target.value })}
                              className="input-field py-1"
                              dir="ltr"
                            />
                          </label>
                          <label className="block text-xs">
                            <span className="mb-0.5 block text-gray-500">نص Alt</span>
                            <input
                              value={slide.alt}
                              onChange={(event) => patchSlide(slide.id, { alt: event.target.value })}
                              className="input-field py-1"
                            />
                          </label>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <SaveButton
                            onClick={() => void persist(slide.id, config)}
                            status={statuses[slide.id]}
                            label="حفظ هذا البانر"
                          />
                          <SaveStatus status={statuses[slide.id]} />
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => void handleMove(slide.id, -1)}
                          disabled={index === 0}
                          className="rounded border border-gray-200 px-2 py-1 text-[11px] text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                          aria-label="تحريك لأعلى"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleMove(slide.id, 1)}
                          disabled={index === config.slides.length - 1}
                          className="rounded border border-gray-200 px-2 py-1 text-[11px] text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                          aria-label="تحريك لأسفل"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemove(slide.id)}
                          className="rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700 hover:bg-red-100"
                        >
                          حذف صورة البنر
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* المعاينة */}
        <section className="card self-start xl:sticky xl:top-32">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-primary-950">معاينة مباشرة</h3>
            <span className="text-[11px] text-gray-500">{slotLabel(slot)}</span>
          </div>
          {activeCount === 0 ? (
            <p className="rounded-brand border border-dashed border-gray-200 p-8 text-center text-xs text-gray-500">
              ستظهر المعاينة بعد إضافة صورة نشطة واحدة على الأقل.
            </p>
          ) : (
            <>
              <SectionBanner slot={slot} />
              <p className="mt-2 text-[11px] leading-6 text-gray-500">
                المعاينة تعمل بنفس مكوّن المتجر وتعرض الصور النشطة فقط، مع التقليب
                التلقائي حسب الإعدادات المحفوظة.
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
