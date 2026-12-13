"use client";

import React from "react"

/**
 * Home Page Banner Carousel Component
 * Displays section banners with carousel functionality
 * Images sourced from banners table; duration configurable
 * RTL compatible by default (inherits from layout)
 */

interface BannerItem {
  id: number
  title_ar: string
  title_en: string | null
  description_ar: string
  description_en: string | null
  image_url: string
  link_url: string | null
  carousel_duration: number
}

interface BannerProps {
  banners: BannerItem[]
}

export const Banner: React.FC<BannerProps> = ({ banners }) => {
  const [activeIndex, setActiveIndex] = React.useState(0)
  const [timeoutId, setTimeoutId] = React.useState<number | null>(null)

  // Start auto-carousel
  React.useEffect(() => {
    if (banners.length <= 1) return
    const duration = banners[activeIndex]?.carousel_duration || 5000
    const id = window.setTimeout(() => {
      setActiveIndex((idx) => (idx + 1) % banners.length)
    }, duration)
    setTimeoutId(id)
    return () => window.clearTimeout(id)
  }, [activeIndex, banners.length])

  const currentBanner = banners[activeIndex]

  return (
    <div className="arabic overflow-hidden rounded-lg border border-gray-200 mb-8">
      {currentBanner && (
        <div className="relative h-64 md:h-80">
          {/* Banner Image */}
          {currentBanner.image_url && (
            <img
              src={currentBanner.image_url}
              alt={currentBanner.title_ar}
              className="w-full h-full object-cover rounded-t-lg"
            />
          )}

          {/* Banner Content overlay */}
          <div className="absolute inset-0 p-4 flex flex-col justify-end">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
              {currentBanner.title_ar}
            </h2>
            {currentBanner.description_ar && (
              <p className="text-lg md:text-xl text-white/80 mb-4">
                {currentBanner.description_ar}
              </p>
            )}
            {currentBanner.link_url && (
              <a
                href={currentBanner.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-white/20 text-white px-4 py-2 rounded mt-2 text-sm hover:text-opacity-100"
              >
                المزيد من التفاصيل
              </a>
            )}
          </div>
        </div>
      )}

      {/* Pagination/Dots */}
      {banners.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex space-x-2">
          {Array.from({ length: banners.length }, (_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-controls="banner-carousel"
              aria-selected={activeIndex === i}
              className="w-2 h-2 rounded-full bg-white/50 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-2"
              onClick={() => setActiveIndex(i)}
            />
          ))}
        </div>
      )}
    </div>
  )
}