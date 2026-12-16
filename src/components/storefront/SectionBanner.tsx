"use client"

/**
 * عرض موحّد لبانر القسم: صور متعددة (حتى 10)، تقليب تلقائي بمدة قابلة
 * للضبط، توقف عند المرور بالماوس، وأزرار تنقل ونقاط. يعود فارغاً إذا لم
 * تُضف صور للقسم، فلا يؤثر على الصفحات الافتراضية.
 */

import { useEffect, useState } from "react"
import { useBannerConfig, type BannerSlot } from "@/lib/store/banners"
import { useEmojisVisible } from "@/lib/store/page-content"
import { stripEmoji } from "@/lib/store/emoji"
import { safeHref, safeImageUrl } from "@/lib/security/urls"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

export function SectionBanner({
  slot,
  className = "",
}: {
  slot: BannerSlot
  className?: string
}) {
  const config = useBannerConfig(slot)
  const showEmojis = useEmojisVisible()
  const { brand } = useActiveBrand()
  const fallbackImage = BRANDS[brand ?? "mirad"].logoUrl
  const slides = config.slides.filter((slide) => slide.isActive !== false).slice(0, 10)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (index >= slides.length) setIndex(0)
  }, [slides.length, index])

  useEffect(() => {
    if (!config.autoPlay || slides.length <= 1 || paused) return
    const delay = Math.max(1, Math.min(30, config.durationSeconds)) * 1000
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % slides.length)
    }, delay)
    return () => window.clearTimeout(timer)
  }, [index, slides.length, config.autoPlay, config.durationSeconds, paused])

  if (slides.length === 0) return null

  const active = slides[Math.min(index, slides.length - 1)]
  const goPrev = () => setIndex((current) => (current - 1 + slides.length) % slides.length)
  const goNext = () => setIndex((current) => (current + 1) % slides.length)

  return (
    <section
      className={`arabic relative overflow-hidden rounded-brand border border-black/5 bg-primary-100 shadow-sm ${className}`}
      aria-label="بانر القسم"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="relative h-52 sm:h-64 lg:h-72">
        {slides.map((slide, slideIndex) => {
          const isActive = slideIndex === index
          const displayTitle = showEmojis ? slide.title : stripEmoji(slide.title)
          const displaySubtitle = showEmojis ? slide.subtitle : stripEmoji(slide.subtitle)
          const imageUrl = safeImageUrl(slide.image_url) || fallbackImage
          const linkUrl = safeHref(slide.link_url)
          const media = (
            <img
              src={imageUrl}
              alt={slide.alt || slide.title || "بانر المتجر"}
              className="h-full w-full object-cover"
              loading={slideIndex === 0 ? "eager" : "lazy"}
              decoding="async"
            />
          )
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isActive ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
              }`}
              aria-hidden={!isActive}
            >
              {linkUrl ? (
                <a
                  href={linkUrl}
                  className="block h-full w-full"
                  target={linkUrl.startsWith("http") ? "_blank" : undefined}
                  rel={linkUrl.startsWith("http") ? "noopener noreferrer" : undefined}
                  tabIndex={isActive ? 0 : -1}
                >
                  {media}
                </a>
              ) : (
                media
              )}

              {(displayTitle || displaySubtitle) && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary-950/90 via-primary-950/50 to-transparent p-5 sm:p-7">
                  {displayTitle ? (
                    <h2 className="text-xl font-bold text-white sm:text-2xl">{displayTitle}</h2>
                  ) : null}
                  {displaySubtitle ? (
                    <p className="mt-1 max-w-2xl text-sm leading-7 text-primary-100">
                      {displaySubtitle}
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          )
        })}

        {slides.length > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/85 p-2 text-primary-950 shadow transition-colors hover:bg-white"
              aria-label="الصورة السابقة"
            >
              ›
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/85 p-2 text-primary-950 shadow transition-colors hover:bg-white"
              aria-label="الصورة التالية"
            >
              ‹
            </button>

            <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
              {slides.map((slide, slideIndex) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setIndex(slideIndex)}
                  className={`h-2 rounded-full transition-all ${
                    slideIndex === index ? "w-6 bg-accent-400" : "w-2 bg-white/70 hover:bg-white"
                  }`}
                  aria-label={`عرض الصورة ${slideIndex + 1}`}
                  aria-current={slideIndex === index}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>

      {slides.length > 1 ? (
        <p className="bg-white px-4 py-1.5 text-center text-[11px] text-gray-500">
          {index + 1} / {slides.length}
          {config.autoPlay ? ` • تقليب تلقائي كل ${config.durationSeconds} ثانية` : " • تقليب يدوي"}
        </p>
      ) : null}

      <span className="sr-only">{active.title}</span>
    </section>
  )
}
