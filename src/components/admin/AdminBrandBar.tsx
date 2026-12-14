"use client"

/**
 * شريط البراند النشط في لوحة التحكم:
 * مبدّل واضح بين مِيرَاد وDrEyYoO + العودة لبوابة الاختيار.
 * كل الأقسام (المنتجات، الباكدجات، البنرات، الطلبات، المحرر المباشر،
 * الإعدادات) تقرأ البراند النشط تلقائياً وتُبطل كاشه عند الحفظ.
 */

import { BRAND_IDS, BRANDS, clearActiveBrand, saveActiveBrand } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

export function AdminBrandBar() {
  const { brand } = useActiveBrand()
  const active = brand ?? "mirad"

  return (
    <div className="border-b border-primary-800 bg-primary-950 text-primary-100">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs">
        <span className="font-bold">البراند النشط في اللوحة والمتجر:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {BRAND_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => saveActiveBrand(id)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                active === id
                  ? "bg-accent-500 text-primary-950"
                  : "border border-primary-700 text-primary-100 hover:bg-primary-800 hover:text-white"
              }`}
              aria-pressed={active === id}
            >
              {BRANDS[id].nameAr}
            </button>
          ))}
          <button
            type="button"
            onClick={() => clearActiveBrand()}
            className="rounded-full border border-primary-700 px-3 py-1 text-[11px] font-medium text-primary-100 hover:bg-primary-800 hover:text-white"
          >
            بوابة البراندات
          </button>
        </div>
        <span className="text-[11px] text-primary-300">
          يُحفظ كل تعديل في براندك المختار ويُبطل كاشه وحده
        </span>
      </div>
    </div>
  )
}
