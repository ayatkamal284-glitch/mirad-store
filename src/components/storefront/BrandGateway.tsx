"use client"

/**
 * بوابة اختيار البراند عند أول زيارة (أو عند مسح الاختيار):
 * بطاقتان عربيتان واضحتان لمِيرَاد وDrEyYoO، والاختيار يُحفظ في localStorage
 * ويُفتح به المتجر مباشرة. لا تُعرض إذا كان هناك براند محفوظ.
 */

import { BRAND_IDS, BRANDS, saveActiveBrand } from "@/lib/brand/brand"
import { useActiveBrand, useBrandThemeSync } from "@/lib/brand/use-brand"

export function BrandGateway() {
  const { brand, ready } = useActiveBrand()
  useBrandThemeSync(brand)

  if (!ready || brand) return null

  return (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto bg-primary-950/95 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="اختيار البراند"
    >
      <div className="mx-auto my-8 w-full max-w-3xl rounded-brand bg-white p-6 shadow-2xl sm:p-10">
        <p className="text-center text-xs font-bold text-accent-700">متجرنا</p>
        <h1 className="mt-2 text-center text-3xl font-bold text-primary-950">اختاري البراند</h1>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm leading-7 text-gray-600">
          سيُحفظ اختيارك على هذا الجهاز، ويمكنك التبديل بين البراندين في أي وقت من أعلى
          الصفحة أو العودة إلى هذه البوابة.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {BRAND_IDS.map((id) => {
            const info = BRANDS[id]
            return (
              <button
                key={id}
                type="button"
                onClick={() => saveActiveBrand(id)}
                className="group flex h-full flex-col items-center rounded-brand border-2 border-gray-100 bg-white p-6 text-center transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-lg"
              >
                <img
                  src={info.logoUrl}
                  alt={`شعار ${info.nameAr}`}
                  className={`h-20 w-20 rounded-full border border-black/5 shadow-sm ${
                    id === "dreyyoo" ? "bg-white object-contain p-1" : "object-cover"
                  }`}
                />
                <span className="mt-4 block text-xl font-bold text-primary-950">{info.nameAr}</span>
                <span className="mt-1 block text-xs font-medium text-primary-600">
                  {info.tagline}
                </span>
                <span className="mt-3 block text-sm leading-7 text-gray-600">
                  {info.description}
                </span>
                <span className="mt-5 inline-block rounded-brand bg-primary-800 px-5 py-2 text-xs font-bold text-white transition-colors group-hover:bg-primary-700">
                  دخول المتجر
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
