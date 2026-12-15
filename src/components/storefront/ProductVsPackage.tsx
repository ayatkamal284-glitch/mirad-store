"use client"

/**
 * مقارنة مبسطة بين المنتج المفرد والباكدج لمساعدة الزائرة على الاختيار
 * قبل الإضافة إلى السلة.
 */

import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"

export function ProductVsPackage() {
  const { brand } = useActiveBrand()
  const brandName = BRANDS[brand ?? "mirad"].nameAr

  return (
    <section className="mt-14 rounded-brand border border-black/5 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold text-primary-950">منتج مفرد أم باكدج؟</h2>
      <p className="mt-2 text-sm leading-7 text-gray-600">
        مقارنة سريعة تساعدك تختاري قبل الإضافة للسلة في {brandName}.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <article className="rounded-brand border border-black/5 bg-surface p-5">
          <h3 className="text-lg font-bold text-primary-950">المنتج المفرد يناسبك لو…</h3>
          <ul className="mt-3 space-y-2 text-sm leading-7 text-gray-600">
            <li>— محتاجة نوعاً واحداً أو فايدة محددة.</li>
            <li>— أول تجربة وعايزة تبدأي بخطوة صغيرة.</li>
            <li>— عندك أساسيات بالفعل وتحتاجي إضافة واحدة.</li>
            <li>— عايزة كمية أصغر أو توزّعي مشترياتك.</li>
          </ul>
        </article>

        <article className="rounded-brand border border-accent-200 bg-accent-50 p-5">
          <h3 className="text-lg font-bold text-primary-950">الباكدج يناسبك لو…</h3>
          <ul className="mt-3 space-y-2 text-sm leading-7 text-gray-700">
            <li>— عايزة روتيناً كاملاً جاهزاً من أول مرة.</li>
            <li>— تفضّلي سعراً أوفر مقارنة بالشراء الفردي.</li>
            <li>— محتاجة كروت استخدام ومتابعة خطوة بخطوة.</li>
            <li>— بتجهزي هدية أو مجموعة لاحتياج كامل.</li>
          </ul>
        </article>
      </div>
    </section>
  )
}
