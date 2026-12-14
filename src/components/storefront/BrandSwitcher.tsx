"use client"

/**
 * مبدّل البراند السريع في الهيدر: مِيرَاد / DrEyYoO مع زر العودة لبوابة
 * الاختيار. التبديل يحدّث كل بيانات المتجر والبنرات والسلة ولوحة التحكم.
 */

import { BRAND_IDS, BRANDS, clearActiveBrand, saveActiveBrand } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

export function BrandSwitcher({ compact = false }: { compact?: boolean }) {
  const { brand } = useActiveBrand()
  const active = brand ?? "mirad"

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <div
        className="flex items-center gap-0.5 rounded-full border border-primary-700 bg-primary-950/50 p-0.5"
        role="group"
        aria-label="تبديل البراند"
      >
        {BRAND_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => saveActiveBrand(id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
              active === id
                ? "bg-accent-500 text-primary-950"
                : "text-primary-100 hover:bg-primary-800 hover:text-white"
            }`}
            aria-pressed={active === id}
          >
            {BRANDS[id].nameAr}
          </button>
        ))}
      </div>
      {compact ? null : (
        <button
          type="button"
          onClick={() => clearActiveBrand()}
          className="rounded-full border border-primary-700 px-2.5 py-1 text-[11px] font-medium text-primary-100 transition-colors hover:bg-primary-800 hover:text-white"
        >
          بوابة البراندات
        </button>
      )}
    </div>
  )
}
