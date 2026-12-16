"use client"

/**
 * تقليب صور الكارت الخارجي (حتى 10 صور):
 * أزرار ونقاط فوق الصورة، منفصلة عن رابط فتح التفاصيل حتى لا تفتح الصفحة
 * أثناء التقليب.
 */

import Link from "next/link"
import { useState } from "react"
import { safeImageUrl } from "@/lib/security/urls"

export function CardImageCarousel({
  href,
  images,
  alt,
  heightClass = "h-52",
  badge,
}: {
  href: string
  images: string[]
  alt: string
  heightClass?: string
  badge?: React.ReactNode
}) {
  const safeImages = images.map(safeImageUrl).filter(Boolean).slice(0, 10)
  const [index, setIndex] = useState(0)

  if (safeImages.length === 0) return null
  const active = Math.min(index, safeImages.length - 1)
  const go = (direction: -1 | 1) =>
    setIndex((current) => (current + direction + safeImages.length) % safeImages.length)

  return (
    <div className="group/media relative overflow-hidden bg-primary-50">
      <Link href={href} className="block" aria-label={alt}>
        <img
          src={safeImages[active]}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={`${heightClass} w-full object-contain p-2 transition-transform duration-500 group-hover/media:scale-105`}
        />
      </Link>

      {badge}

      {safeImages.length > 1 ? (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              go(-1)
            }}
            className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/85 px-2 py-0.5 text-lg font-bold text-primary-950 shadow transition-colors hover:bg-white"
            aria-label="الصورة السابقة"
          >
            ›
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              go(1)
            }}
            className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/85 px-2 py-0.5 text-lg font-bold text-primary-950 shadow transition-colors hover:bg-white"
            aria-label="الصورة التالية"
          >
            ‹
          </button>
          <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1">
            {safeImages.map((image, dotIndex) => (
              <button
                key={`${image}-${dotIndex}`}
                type="button"
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  setIndex(dotIndex)
                }}
                className={`h-1.5 rounded-full transition-all ${
                  dotIndex === active ? "w-4 bg-accent-400" : "w-1.5 bg-white/80 hover:bg-white"
                }`}
                aria-label={`عرض الصورة ${dotIndex + 1}`}
                aria-current={dotIndex === active}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}
