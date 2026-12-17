"use client"

import Link from "next/link"
import { useState } from "react"
import type { MiradItem } from "@/lib/catalog/mirad"
import { getItemStock } from "@/lib/catalog/mirad"
import { getItemHref } from "@/lib/catalog/store"
import {
  estimateWeeksSupply,
  findClosestAlternative,
  getPrepChecklist,
  getRoutineCadence,
} from "@/lib/catalog/routine"

export function RoutineAndPrepCard({
  item,
  allItems,
}: {
  item: MiradItem
  allItems: MiradItem[]
}) {
  const [usesPerWeek, setUsesPerWeek] = useState(3)
  const cadence = getRoutineCadence(item)
  const prepItems = getPrepChecklist(item)
  const weeks = estimateWeeksSupply(item.section, usesPerWeek)
  const stock = getItemStock(item)
  const isOutOfStock = item.availability !== "available" || stock <= 0
  const alternative = isOutOfStock ? findClosestAlternative(item, allItems) : null

  return (
    <div className="mt-6 space-y-4">
      {alternative ? (
        <div className="rounded-brand border border-amber-200 bg-amber-50/80 p-4">
          <p className="text-xs font-bold text-amber-900">هذا الصنف غير متاح حالياً — أقرب بديل متوفر:</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-primary-950">{alternative.name}</p>
              <p className="text-xs text-gray-600">
                {cadence === "daily" ? "روتين يومي" : "جلسة أسبوعية"} • جاهز للطلب
              </p>
            </div>
            <Link
              href={getItemHref(alternative)}
              className="rounded-brand bg-primary-800 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-primary-700"
            >
              عرض البديل
            </Link>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-brand border border-black/5 bg-stone-50/80 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-primary-950">ماذا تحتاجين قبل البدء؟</h2>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-primary-800 border border-black/5">
              {cadence === "daily" ? "روتين يومي" : "روتين أسبوعي"}
            </span>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-6 text-gray-700">
            {prepItems.map((entry) => (
              <li key={entry} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-700" />
                <span>{entry}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-brand border border-black/5 bg-stone-50/80 p-4">
          <h2 className="text-sm font-bold text-primary-950">حاسبة مدة كفاية العبوة</h2>
          <p className="mt-1 text-xs text-gray-600">كم مرة تستخدمينها في الأسبوع؟</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[1, 2, 3, 5, 7].map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => setUsesPerWeek(count)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                  usesPerWeek === count
                    ? "border-primary-800 bg-primary-800 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {count}× / أسبوع
              </button>
            ))}
          </div>
          <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs font-bold text-primary-900 border border-black/5">
            تكفي تقريباً: <span className="numeric text-sm">{weeks}</span> {weeks === 1 ? "أسبوع" : "أسابيع"}
          </p>
        </div>
      </div>
    </div>
  )
}
