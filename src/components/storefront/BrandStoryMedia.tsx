"use client"

/**
 * صورة قسم الحكاية في الرئيسية: تتبع البراند النشط وتُقرأ من المحرر المباشر.
 * عرض مِيرَاد يبقى كما هو تماماً، وعرض DrEyYoO يظهر لوجوه دون قص.
 */

import { usePageField } from "@/lib/store/page-content"
import { useActiveBrand } from "@/lib/brand/use-brand"

export function BrandStoryMedia() {
  const { brand } = useActiveBrand()
  const src = usePageField("home", "storyImageUrl")
  const alt = usePageField("home", "storyImageAlt")
  const isDreyyoo = brand === "dreyyoo"

  return (
    <div className={`h-full min-h-64 ${isDreyyoo ? "bg-white" : "bg-primary-800"}`}>
      <img
        src={src}
        alt={alt}
        className={isDreyyoo ? "h-full w-full object-contain p-8" : "h-full w-full object-cover"}
      />
    </div>
  )
}
