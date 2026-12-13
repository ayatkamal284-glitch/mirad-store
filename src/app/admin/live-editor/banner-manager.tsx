"use client"

/**
 * إدارة بانرات الأقسام — نظام موحّد لكل قسم:
 * من 1 إلى 10 صور، تقليب تلقائي اختياري، ومدة بالثواني (1–30).
 * تُحفظ الإعدادات فوراً وتظهر في المتجر.
 */

import { useEffect, useState } from "react"
import { uploadImage } from "@/lib/api/client"
import { SectionBanner } from "@/components/storefront/SectionBanner"
import {
  BANNER_SLOTS,
  BANNERS_UPDATED_EVENT,
  MAX_BANNER_SLIDES,
  MAX_BANNER_SECONDS,
  MIN_BANNER_SECONDS,
  addBannerSlide,
  getBannerConfig,
  moveBannerSlide,
  readBanners,
  removeBannerSlide,
  saveBannerConfig,
  updateBannerSlide,
  type BannerConfig,
  type BannerSlot,
} from "@/lib/store/banners"

const EMPTY_DRAFT = { image_url: "", title: "", subtitle: "", link_url: "", alt: "" }

export function BannerManager() {
  const [slot, setSlot] = useState<BannerSlot>("home")
  const [config, setConfig] = useState<BannerConfig>({
    slides: [],
    durationSeconds: 5,
    autoPlay: true,
  })
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const refresh = (target: BannerSlot = slot) => setConfig(getBannerConfig(target))

  useEffect(() => {
    refresh()
    const sync = () => refresh()
    window.addEventListener(BANNERS_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(BANNERS_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot])

  const selectSlot = (next: BannerSlot) => {
    setSlot(next)
    setDraft(EMPTY_DRAFT)
    setMessage(null)
    setConfig(getBannerConfig(next))
  }

  const handleUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    setUploadError(null)
    const result = await uploadImage(file)
    setUploading(false)
    if (result.ok && result.url) {
      setDraft((current) => ({ ...current, image_url: result.url as string }))
    } else {
      setUploadError(result.error ?? "تعذّر رفع الصورة.")
    }
  }

  const handleAdd = () => {    const result = addBannerSlide(slot, draft)
    if (!result.success) {
      setMessage({ type: "error", text: result.error ?? "تعذّرت الإضافة." })
      return
    }
    setConfig(result.config)
    setDraft(EMPTY_DRAFT)
    setMessage({
      type: "success",
      text: `أُضيفت الصورة ${result.config.slides.length} إلى بانر «${slotLabel(slot)}».`,
    })
  }

  const handleRemove = (id: string) => {
    setConfig(removeBannerSlide(slot, id))
    setMessage({ type: "success", text: "تم حذف الصورة من البانر." })
  }

  const handleDuration = (seconds: number) => {
    const clamped = Math.max(MIN_BANNER_SECONDS, Math.min(MAX_BANNER_SECONDS, seconds || 1))
    const result = saveBannerConfig(slot, { ...config, durationSeconds: clamped })
    setConfig(result.config)
  }

  const handleAutoPlay = (autoPlay: boolean) => {
    const result = saveBannerConfig(slot, { ...config, autoPlay })
    setConfig(result.config)
  }

  const remaining = MAX_BANNER_SLIDES - config.slides.length

  return (
    <div className="arabic">
      {/* اختيار القسم */}
      <div className="card mb-5">
        <h2 className="mb-1 font-bold text-primary-950">بانرات الأقسام</h2>
        <p className="mb-3 text-sm text-gray-600">
          نظام موحّد لكل بانر: حتى {MAX_BANNER_SLIDES} صور، تقليب تلقائي، ومدة بالثواني.
          اختاري القسم ثم أضيفي الصور.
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

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          {/* إعدادات البانر */}
          <section className="card">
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
                  onChange={(event) => handleDuration(Number(event.target.value))}
                  className="input-field max-w-28"
                />
              </label>
              <label className="flex items-center gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={config.autoPlay}
                  onChange={(event) => handleAutoPlay(event.target.checked)}
                  className="h-4 w-4"
                />
                تقليب تلقائي (Slider)
              </label>
              <span className="pb-2 text-xs text-gray-500">
                {config.slides.length} / {MAX_BANNER_SLIDES} صور
              </span>
            </div>
          </section>

          {/* إضافة صورة */}
          <section className="card">
            <h3 className="mb-3 font-bold text-primary-950">إضافة صورة إلى بانر «{slotLabel(slot)}»</h3>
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
                  {uploading ? "جارٍ الرفع…" : "رفع صورة (حتى 5MB)"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    className="hidden"
                    disabled={uploading}
                    onChange={(event) => void handleUpload(event.target.files?.[0])}
                  />
                </label>
                {draft.image_url ? (
                  <img
                    src={draft.image_url}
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
              onClick={handleAdd}
              disabled={remaining <= 0}
              className="btn-primary mt-4 disabled:opacity-50"
            >
              {remaining > 0 ? `إضافة الصورة (${remaining} متاحة)` : "الحد الأقصى مكتمل"}
            </button>
          </section>

          {/* الصور الحالية */}
          <section className="card">
            <h3 className="mb-3 font-bold text-primary-950">صور البانر الحالية</h3>
            {config.slides.length === 0 ? (
              <p className="rounded-brand border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
                لا توجد صور لهذا القسم بعد. أضيفي صورة واحدة على الأقل ليظهر البانر في المتجر.
              </p>
            ) : (
              <ol className="space-y-3">
                {config.slides.map((slide, index) => (
                  <li key={slide.id} className="rounded-brand border border-gray-100 p-3">
                    <div className="flex flex-wrap items-start gap-3">
                      <img
                        src={slide.image_url}
                        alt={slide.alt}
                        className="h-20 w-28 rounded-brand border border-gray-100 object-cover"
                      />
                      <div className="min-w-48 flex-1">
                        <div className="mb-1 text-[11px] font-bold text-gray-500">
                          صورة {index + 1}
                        </div>
                        <label className="mb-2 block text-xs">
                          <span className="mb-0.5 block text-gray-500">رابط الصورة</span>
                          <input
                            defaultValue={slide.image_url}
                            onBlur={(event) =>
                              setConfig(
                                updateBannerSlide(slot, slide.id, {
                                  image_url: event.target.value.trim(),
                                }),
                              )
                            }
                            className="input-field py-1"
                            dir="ltr"
                          />
                        </label>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <label className="block text-xs">
                            <span className="mb-0.5 block text-gray-500">العنوان</span>
                            <input
                              defaultValue={slide.title}
                              onBlur={(event) =>
                                setConfig(
                                  updateBannerSlide(slot, slide.id, { title: event.target.value }),
                                )
                              }
                              className="input-field py-1"
                            />
                          </label>
                          <label className="block text-xs">
                            <span className="mb-0.5 block text-gray-500">الوصف</span>
                            <input
                              defaultValue={slide.subtitle}
                              onBlur={(event) =>
                                setConfig(
                                  updateBannerSlide(slot, slide.id, {
                                    subtitle: event.target.value,
                                  }),
                                )
                              }
                              className="input-field py-1"
                            />
                          </label>
                          <label className="block text-xs">
                            <span className="mb-0.5 block text-gray-500">رابط التوجيه</span>
                            <input
                              defaultValue={slide.link_url}
                              onBlur={(event) =>
                                setConfig(
                                  updateBannerSlide(slot, slide.id, {
                                    link_url: event.target.value.trim(),
                                  }),
                                )
                              }
                              className="input-field py-1"
                              dir="ltr"
                            />
                          </label>
                          <label className="block text-xs">
                            <span className="mb-0.5 block text-gray-500">نص Alt</span>
                            <input
                              defaultValue={slide.alt}
                              onBlur={(event) =>
                                setConfig(
                                  updateBannerSlide(slot, slide.id, { alt: event.target.value }),
                                )
                              }
                              className="input-field py-1"
                            />
                          </label>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => setConfig(moveBannerSlide(slot, slide.id, -1))}
                          disabled={index === 0}
                          className="rounded border border-gray-200 px-2 py-1 text-[11px] text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                          aria-label="تحريك لأعلى"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfig(moveBannerSlide(slot, slide.id, 1))}
                          disabled={index === config.slides.length - 1}
                          className="rounded border border-gray-200 px-2 py-1 text-[11px] text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                          aria-label="تحريك لأسفل"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemove(slide.id)}
                          className="rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700 hover:bg-red-100"
                        >
                          حذف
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
          {config.slides.length === 0 ? (
            <p className="rounded-brand border border-dashed border-gray-200 p-8 text-center text-xs text-gray-500">
              ستظهر المعاينة بعد إضافة أول صورة.
            </p>
          ) : (
            <>
              <SectionBanner slot={slot} />
              <p className="mt-2 text-[11px] leading-6 text-gray-500">
                المعاينة تعمل بنفس مكوّن المتجر، وتعرض التقليب التلقائي حسب المدة المحفوظة.
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function slotLabel(slot: BannerSlot): string {
  return BANNER_SLOTS.find((entry) => entry.id === slot)?.label ?? slot
}
