"use client"

/**
 * شريط البراند النشط في لوحة التحكم:
 * مبدّل واضح بين مِيرَاد وDrEyYoO + العودة لبوابة الاختيار.
 * كل الأقسام (المنتجات، الباكدجات، البنرات، الطلبات، المحرر المباشر،
 * الإعدادات) تقرأ البراند النشط تلقائياً وتُبطل كاشه عند الحفظ.
 */

import { BRAND_IDS, BRANDS, clearActiveBrand, saveActiveBrand } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { LayoutThemeSwitcher } from "@/components/storefront/LayoutThemeSwitcher"

export function AdminBrandBar() {
  const { brand } = useActiveBrand()
  const active = brand ?? "mirad"

  return (
    <div className="border-b border-primary-800 bg-primary-950 text-primary-100">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <img
            src={BRANDS[active].logoUrl}
            alt=""
            className={`h-7 w-7 rounded-full border border-primary-700 ${
              active === "dreyyoo" ? "bg-white object-contain p-0.5" : "object-cover"
            }`}
          />
          <div className="leading-tight">
            <span className="block text-[10px] text-primary-300">البراند النشط</span>
            <span className="font-bold text-white">{BRANDS[active].nameAr}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="اختيار البراند">
          {BRAND_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => saveActiveBrand(id)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                active === id
                  ? "bg-accent-500 text-primary-950 shadow-sm"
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
            className="rounded-full border border-primary-700 px-3 py-1.5 text-[11px] font-medium text-primary-100 hover:bg-primary-800 hover:text-white"
          >
            بوابة البراندات
          </button>
          <LayoutThemeSwitcher />
        </div>
        <span className="hidden text-[11px] text-primary-300 lg:inline">
          كل قسم يعرض بيانات البراند المختار فقط ويُبطل كاشه وحده
        </span>
      </div>
    </div>
  )
}
