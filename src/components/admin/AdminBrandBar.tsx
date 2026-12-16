"use client"

/**
 * شريط البراند النشط في لوحة التحكم:
 * يعرض البراند المختار من البوابة، وزر «البوابة» الوحيد للتبديل بين البراندين.
 * كل الأقسام (المنتجات، الباكدجات، البنرات، الطلبات، المحرر المباشر،
 * الإعدادات) تقرأ البراند النشط تلقائياً وتُبطل كاشه عند الحفظ.
 */

import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { LayoutThemeSwitcher } from "@/components/storefront/LayoutThemeSwitcher"
import { reopenAdminGateway } from "@/lib/admin/gateway"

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
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => reopenAdminGateway()}
            className="rounded-full bg-accent-500 px-3 py-1.5 text-[11px] font-bold text-primary-950 shadow-sm transition-colors hover:bg-accent-400"
          >
            البوابة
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
