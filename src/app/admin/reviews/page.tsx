"use client"

/**
 * مراجعة تقييمات العميلات: الموافقة، الرفض، الحذف، وتمييز الآراء
 * لتظهر في الصفحة الرئيسية. كل القرارات تنعكس فوراً في المتجر.
 */

import { useMemo, useState } from "react"
import { Stars } from "@/components/storefront/Stars"
import {
  approveReview,
  countReviews,
  deleteReview,
  rejectReview,
  setReviewFeatured,
  useStoreReviews,
  type ReviewStatus,
} from "@/lib/reviews/store"

type Filter = "all" | ReviewStatus | "featured"

const STATUS_META: Record<ReviewStatus, { label: string; className: string }> = {
  pending: { label: "بانتظار المراجعة", className: "bg-amber-100 text-amber-800 border-amber-200" },
  approved: { label: "منشور", className: "bg-green-100 text-green-800 border-green-200" },
  rejected: { label: "مرفوض", className: "bg-gray-200 text-gray-700 border-gray-300" },
}

export default function AdminReviewsPage() {
  const { reviews, ready, refresh } = useStoreReviews()
  const [filter, setFilter] = useState<Filter>("pending")
  const [message, setMessage] = useState<string | null>(null)

  const counts = useMemo(() => countReviews(reviews), [reviews])

  const filtered = useMemo(() => {
    const list = [...reviews].sort((a, b) => b.date.localeCompare(a.date))
    if (filter === "all") return list
    if (filter === "featured") return list.filter((review) => review.isFeatured && review.status === "approved")
    return list.filter((review) => review.status === filter)
  }, [reviews, filter])

  const act = async (action: () => Promise<boolean>, successText: string) => {
    const ok = await action()
    if (ok) {
      await refresh()
      setMessage(successText)
    } else {
      setMessage("تعذّر تنفيذ الإجراء.")
    }
  }

  return (
    <main className="arabic">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-primary-950">مراجعة التقييمات وآراء العميلات</h1>
          <p className="mt-1 text-sm text-gray-600">
            اعتمدي التقييمات المناسبة أو ارفضيها، واختاري الآراء المميزة التي تظهر في
            الصفحة الرئيسية بزر «عرض في الصفحة الرئيسية».
          </p>
        </header>

        {message ? (
          <div className="mb-5 rounded-brand border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900" role="status">
            {message}
          </div>
        ) : null}

        <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="الإجمالي" value={counts.total} />
          <Stat label="بانتظار المراجعة" value={counts.pending} tone="amber" />
          <Stat label="منشورة" value={counts.approved} tone="green" />
          <Stat label="مرفوضة" value={counts.rejected} tone="gray" />
          <Stat label="مميزة بالرئيسية" value={counts.featured} tone="purple" />
        </section>

        <section className="card mb-5 flex flex-wrap gap-2">
          {(
            [
              ["pending", `بانتظار المراجعة (${counts.pending})`],
              ["approved", `منشورة (${counts.approved})`],
              ["featured", `مميزة (${counts.featured})`],
              ["rejected", `مرفوضة (${counts.rejected})`],
              ["all", `الكل (${counts.total})`],
            ] as [Filter, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === value
                  ? "border-primary-700 bg-primary-700 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {label}
            </button>
          ))}
        </section>

        <section className="space-y-3">
          {!ready ? (
            <p className="card text-center text-sm text-gray-500">جارٍ التحميل…</p>
          ) : filtered.length === 0 ? (
            <div className="card text-center">
              <p className="font-bold text-primary-900">لا توجد تقييمات في هذا التصنيف.</p>
              <p className="mt-1 text-sm text-gray-500">
                تظهر التقييمات الجديدة هنا فور إرسالها من صفحات المنتجات.
              </p>
            </div>
          ) : (
            filtered.map((review) => {
              const meta = STATUS_META[review.status]
              return (
                <article
                  key={review.id}
                  className="rounded-brand border border-primary-100 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Stars rating={review.rating} size="sm" />
                        <span className="text-sm font-bold text-primary-900">{review.name}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.className}`}>
                          {meta.label}
                        </span>
                        {review.isFeatured && review.status === "approved" ? (
                          <span className="rounded-full border border-purple-200 bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800">
                            ★ مميز بالرئيسية
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 text-sm leading-7 text-gray-700">«{review.comment}»</p>
                      <p className="mt-1 text-[11px] text-gray-500">
                        عن: {review.itemName || `صنف #${review.itemId}`} • {review.date}
                        {review.source === "submission" ? " • من العميلة" : " • تقييم أساسي"}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {review.status !== "approved" ? (
                        <button
                          type="button"
                          onClick={() =>
                            void act(() => approveReview(review.id), "تم اعتماد التقييم ونشره في المتجر.")
                          }
                          className="rounded-brand border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-bold text-green-800 hover:bg-green-100"
                        >
                          قبول ونشر
                        </button>
                      ) : null}

                      {review.status === "approved" ? (
                        <button
                          type="button"
                          onClick={() =>
                            void act(
                              () => setReviewFeatured(review.id, !review.isFeatured),
                              review.isFeatured
                                ? "تم إلغاء عرض التقييم في الصفحة الرئيسية."
                                : "تم تمييز التقييم — سيظهر في الصفحة الرئيسية.",
                            )
                          }
                          className={`rounded-brand border px-2.5 py-1 text-[11px] font-bold ${
                            review.isFeatured
                              ? "border-purple-200 bg-purple-50 text-purple-800 hover:bg-purple-100"
                              : "border-primary-200 bg-primary-50 text-primary-800 hover:bg-primary-100"
                          }`}
                        >
                          {review.isFeatured ? "إلغاء العرض بالرئيسية" : "عرض في الصفحة الرئيسية"}
                        </button>
                      ) : null}

                      {review.status !== "rejected" ? (
                        <button
                          type="button"
                          onClick={() =>
                            void act(() => rejectReview(review.id), "تم رفض التقييم وإخفاؤه.")
                          }
                          className="rounded-brand border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                        >
                          رفض
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm("حذف هذا التقييم نهائياً؟")) return
                          void act(() => deleteReview(review.id), "تم حذف التقييم نهائياً.")
                        }}
                        className="rounded-brand border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                </article>
              )
            })
          )}
        </section>

        <p className="mt-4 text-xs leading-6 text-gray-500">
          التقييم المميز يظهر في قسم «آراء عميلات مِيرَاد» بالصفحة الرئيسية، والتقييم
          المنشور يظهر في صفحة الصنف. لا يمكن تمييز تقييم غير منشور.
        </p>
      </div>
    </main>
  )
}

function Stat({
  label,
  value,
  tone = "default",
}: {
  label: string
  value: number
  tone?: "default" | "amber" | "green" | "gray" | "purple"
}) {
  const tones: Record<string, string> = {
    default: "text-primary-950",
    amber: "text-amber-700",
    green: "text-green-700",
    gray: "text-gray-600",
    purple: "text-purple-700",
  }
  return (
    <div className="card">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`mt-1 text-xl font-bold ${tones[tone]}`}>{value}</div>
    </div>
  )
}
