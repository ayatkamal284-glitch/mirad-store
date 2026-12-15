"use client"

/**
 * صورة قسم الحكاية في الرئيسية: تتبع البراند النشط وتُقرأ من المحرر المباشر.
 * عرض مِيرَاد يبقى كما هو تماماً، وعرض DrEyYoO يظهر لوجوه دون قص.
 */

import { usePageField } from "@/lib/store/page-content"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { BRANDS } from "@/lib/brand/brand"
import { safeImageUrl } from "@/lib/security/urls"

export function BrandStoryMedia() {
  const { brand } = useActiveBrand()
  const src = usePageField("home", "storyImageUrl")
  const alt = usePageField("home", "storyImageAlt")
  const isDreyyoo = brand === "dreyyoo"
  const image = safeImageUrl(src) || BRANDS[brand ?? "mirad"].logoUrl

  return (
    <div className={`h-full min-h-64 ${isDreyyoo ? "bg-white" : "bg-primary-800"}`}>
      <img
        src={image}
        alt={alt}
        className={isDreyyoo ? "h-full w-full object-contain p-8" : "h-full w-full object-cover"}
      />
    </div>
  )
}
