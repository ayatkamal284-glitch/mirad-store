"use client"

/**
 * بوابة اختيار البراند في بداية كل زيارة جديدة:
 * - تظهر أولاً عند أول فتح للموقع في كل جلسة تصفح (حتى لو كان هناك براند محفوظ)،
 *   فلا تُقاطع التنقل الداخلي بعد الاختيار.
 * - إذا لم يكن هناك براند محفوظ تظهر في أي صفحة.
 * - الروابط المباشرة الداخلية لا تُعطَّل: البوابة لا تُفرض عليها عند وجود اختيار سابق.
 * - الاختيار يُحفظ في localStorage ثم ينتقل تلقائياً إلى الصفحة الرئيسية للبراند.
 */

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { BRAND_IDS, BRANDS, saveActiveBrand, type BrandId } from "@/lib/brand/brand"
import { useActiveBrand, useBrandThemeSync } from "@/lib/brand/use-brand"

/** تُحفظ في sessionStorage: زيارة جديدة (تبويب/جلسة) تعني بوابة من جديد. */
const GATEWAY_SEEN_KEY = "mirad_gateway_seen"

function gatewaySeen(): boolean {
  if (typeof window === "undefined") return true
  try {
    return window.sessionStorage.getItem(GATEWAY_SEEN_KEY) === "1"
  } catch {
    return true
  }
}

function markGatewaySeen(): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(GATEWAY_SEEN_KEY, "1")
  } catch {
    // تجاهل تعذّر التخزين
  }
}

export function BrandGateway() {
  const { brand, ready } = useActiveBrand()
  const [seen, setSeen] = useState<boolean | null>(null)
  const pathname = usePathname()
  const router = useRouter()
  useBrandThemeSync(brand)

  useEffect(() => {
    setSeen(gatewaySeen())
  }, [])

  const isHome = pathname === "/" || pathname === ""
  // تظهر عند غياب أي اختيار في أي صفحة، أو أول الزيارة على الرئيسية.
  const visible = ready && seen !== null && (brand === null || (!seen && isHome))

  useEffect(() => {
    if (!visible) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [visible])

  if (!visible) return null

  const choose = (id: BrandId) => {
    saveActiveBrand(id)
    markGatewaySeen()
    setSeen(true)
    // الانتقال التلقائي إلى الرئيسية الخاصة بالبراند المختار.
    if (!isHome) router.push("/")
  }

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
            const isActive = brand === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => choose(id)}
                aria-pressed={isActive}
                className={`group flex h-full flex-col items-center rounded-brand border-2 bg-white p-6 text-center transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-lg ${
                  isActive ? "border-primary-300" : "border-gray-100"
                }`}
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
                  {isActive ? "المتابعة إلى المتجر" : "دخول المتجر"}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
