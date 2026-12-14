"use client"

/**
 * سطر الهوية أسفل صورة الهيرو: يتبع البراند النشط،
 * ونص مِيرَاد يبقى حرفياً كما هو.
 */

import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

const CAPTIONS = {
  mirad: {
    title: "مِيرَاد",
    line: "جمال من قلب الطبيعة — لكل شعر وبشرة وجسم.",
  },
  dreyyoo: {
    title: "DrEyYoO",
    line: "Rooted in Nature — مشروبات عشبية وعناية صحية.",
  },
} as const

export function BrandHeroCaption() {
  const { brand } = useActiveBrand()
  const id = brand === "dreyyoo" ? "dreyyoo" : "mirad"
  const caption = CAPTIONS[id]

  return (
    <>
      <p className="text-lg font-bold text-white">{caption.title || BRANDS[id].nameAr}</p>
      <p className="mt-1 text-sm text-primary-200">{caption.line}</p>
    </>
  )
}
