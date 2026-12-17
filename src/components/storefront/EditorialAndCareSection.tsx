"use client"

import { useMemo, useState } from "react"
import type { MiradItem } from "@/lib/catalog/mirad"
import { getItemImages } from "@/lib/catalog/mirad"
import { useStoreReviews } from "@/lib/reviews/store"
import { safeImageUrl } from "@/lib/security/urls"
import { ProductCard } from "./ProductCard"

const CARE_GUIDE_CARDS = [
  {
    title: "روتين الشعر بالأعشاب والحناء",
    cadence: "أسبوعي",
    summary:
      "تجهيز الخليط بماء دافئ أو فاتر حسب الوصفة، وتوزيعه على الفروة أو الخصل ضمن روتين أسبوعي منتظم للعناية الطبيعية.",
  },
  {
    title: "عناية البشرة والجسم",
    cadence: "أسبوعي / منتظم",
    summary:
      "اختيار تركيبات لطيفة وتجربة بسيطة على جزء صغير أولاً، مع الحفاظ على ترطيب منتظم وتناسق الخطوات.",
  },
  {
    title: "المشروبات العشبية والروتين اليومي",
    cadence: "يومي",
    summary:
      "إضافة سهلة لروتينك اليومي بأعشاب مختارة بعناية — تُعد ضمن نمط الحياة والعناية اليومية وليست بديلاً طبياً أو علاجاً.",
  },
]

function itemPopularityScore(item: MiradItem): number {
  const anyItem = item as unknown as Record<string, unknown>
  const count = Number(anyItem.rating_count ?? anyItem.reviews_count ?? 0)
  const rating = Number(anyItem.rating ?? 0)
  const featuredBoost = item.is_featured ? 10 : 0
  return featuredBoost + (Number.isFinite(count) ? count : 0) + (Number.isFinite(rating) ? rating : 0)
}

export function EditorialAndCareSection({ items }: { items: MiradItem[] }) {
  const [tab, setTab] = useState<"latest" | "popular">("latest")
  const { reviews } = useStoreReviews()

  const visibleItems = useMemo(
    () => items.filter((entry) => entry.availability !== "hidden" && entry.section !== "package"),
    [items]
  )

  const latestItems = useMemo(() => {
    const copy = [...visibleItems].reverse()
    return copy.slice(0, 4)
  }, [visibleItems])

  const popularItems = useMemo(() => {
    const scored = [...visibleItems].sort((a, b) => itemPopularityScore(b) - itemPopularityScore(a))
    return scored.slice(0, 4)
  }, [visibleItems])

  const galleryPhotos = useMemo(() => {
    const list: Array<{ src: string; alt: string; caption: string }> = []
    for (const rev of reviews) {
      const anyRev = rev as unknown as Record<string, unknown>
      const rawImgs = Array.isArray(anyRev.images)
        ? anyRev.images
        : anyRev.image
          ? [anyRev.image]
          : []
      for (const raw of rawImgs) {
        const safe = safeImageUrl(String(raw ?? ""))
        if (safe && list.length < 4) {
          list.push({
            src: safe,
            alt: `تجربة ${rev.name || "عميلة"}`,
            caption: rev.name || "تجربة عميلة",
          })
        }
      }
    }
    if (list.length === 0) {
      for (const entry of visibleItems.slice(0, 4)) {
        const imgs = getItemImages(entry)
        if (imgs[0]) {
          list.push({
            src: imgs[0],
            alt: entry.name,
            caption: entry.name,
          })
        }
      }
    }
    return list.slice(0, 4)
  }, [reviews, visibleItems])

  const activeList = tab === "latest" ? latestItems : popularItems

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 space-y-14">
      {/* 1. أحدث الإضافات والأكثر طلباً */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-primary-950">أحدث الإضافات والأكثر طلباً</h2>
            <p className="mt-1 text-sm text-gray-600">
              تصفّحي أحدث ما أضفناه أو الأصناف الأكثر طلباً وتفضيلاً.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("latest")}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === "latest"
                  ? "bg-primary-900 text-white"
                  : "border border-black/10 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              أحدث الإضافات
            </button>
            <button
              type="button"
              onClick={() => setTab("popular")}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === "popular"
                  ? "bg-primary-900 text-white"
                  : "border border-black/10 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              الأكثر طلباً
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {activeList.map((entry) => (
            <ProductCard key={`${tab}-${entry.id}`} item={entry} />
          ))}
        </div>
      </div>

      {/* 2. دليل العناية والروتين */}
      <div className="rounded-brand border border-black/10 bg-stone-50/80 p-6">
        <h2 className="text-xl font-bold text-primary-950">دليل العناية والروتين</h2>
        <p className="mt-1 text-xs text-gray-600">
          خطوات مبسّطة لتنظيم روتينك اليومي والأسبوعي كعناية طبيعية متوازنة وليست علاجاً طبياً.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {CARE_GUIDE_CARDS.map((card) => (
            <article
              key={card.title}
              className="rounded-brand border border-black/5 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-primary-950">{card.title}</h3>
                <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-bold text-primary-800">
                  {card.cadence}
                </span>
              </div>
              <p className="mt-2.5 text-xs leading-6 text-gray-700">{card.summary}</p>
            </article>
          ))}
        </div>
      </div>

      {/* 3. معرض التجارب المصوّر */}
      {galleryPhotos.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-primary-950">معرض التجارب واللقطات</h2>
          <p className="mt-1 text-xs text-gray-600">
            لقطات خفيفة التحميل ومناسبة لتصفّح أسرع حتى على الشبكات الضعيفة.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {galleryPhotos.map((photo, index) => (
              <figure
                key={`${photo.caption}-${index}`}
                className="overflow-hidden rounded-brand border border-black/5 bg-white shadow-sm"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  className="h-44 w-full object-cover"
                />
                <figcaption className="p-2.5 text-center text-xs font-bold text-primary-950 line-clamp-1">
                  {photo.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
