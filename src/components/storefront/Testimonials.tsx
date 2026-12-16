"use client"

import { featuredReviews as staticFeatured, getMiradItem } from "@/lib/catalog/mirad"
import { useStoreReviews } from "@/lib/reviews/store"
import { BRANDS } from "@/lib/brand/brand"
import { useActiveBrand } from "@/lib/brand/use-brand"
import { Stars } from "./Stars"

export function Testimonials() {
  const { reviews, ready } = useStoreReviews()
  const { brand } = useActiveBrand()
  const brandName = BRANDS[brand ?? "mirad"].nameAr

  const featured = reviews.filter(
    (review) => review.status === "approved" && review.isFeatured,
  )

  // أثناء التحميل نعرض الآراء الأساسية لمِيرَاد فقط، ولا شيء لغيرها.
  const list = ready
    ? featured
    : brand === "mirad"
      ? staticFeatured.map((review) => ({
          id: `seed-${review.id}`,
          itemId: review.itemId,
          itemName: getMiradItem(review.itemId)?.name ?? "",
          name: review.name,
          rating: review.rating,
          comment: review.comment,
        }))
      : []

  return (
    <section className="mx-auto max-w-7xl px-4" aria-labelledby="testimonials-title">
      <div className="text-center">
        <p className="text-sm font-bold text-primary-600">آراء عميلات {brandName}</p>
        <h2 id="testimonials-title" className="mt-2 text-3xl font-bold text-primary-950">
          تجارب حقيقية… بلمسة طبيعية
        </h2>
      </div>

      {ready && list.length === 0 ? (
        <p className="mt-8 rounded-brand border border-dashed border-black/10 bg-white p-8 text-center text-sm text-gray-500">
          لا توجد آراء مميزة بعد — تظهر هنا الآراء التي تختارها الإدارة للعرض.
        </p>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {list.map((review) => {
            const itemName =
              review.itemName || (brand === "mirad" ? getMiradItem(review.itemId)?.name ?? "" : "")
            return (
              <figure
                key={review.id}
                className="flex h-full flex-col rounded-brand border border-black/5 bg-white p-5 shadow-sm"
              >
                <Stars rating={review.rating} size="sm" />
                <blockquote className="mt-3 flex-1 text-sm leading-7 text-gray-700">
                  «{review.comment}»
                </blockquote>
                <figcaption className="mt-4 border-t border-black/5 pt-3">
                  <span className="block text-sm font-bold text-primary-900">{review.name}</span>
                  {itemName && (
                    <span className="block text-xs text-gray-500">عن {itemName}</span>
                  )}
                </figcaption>
              </figure>
            )
          })}
        </div>
      )}
    </section>
  )
}
