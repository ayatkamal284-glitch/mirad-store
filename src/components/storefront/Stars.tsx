import type { MiradReview } from "@/lib/catalog/mirad"
import { getAverageRating } from "@/lib/catalog/mirad"

export function Stars({ rating, size = "md" }: { rating: number; size?: "sm" | "md" | "lg" }) {
  const sizeClass = size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-lg"
  const rounded = Math.round(rating)
  return (
    <span
      className={`inline-flex items-center gap-0.5 ${sizeClass}`}
      role="img"
      aria-label={`التقييم ${rating.toFixed(1)} من 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={star <= rounded ? "text-accent-500" : "text-black/15"} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  )
}

export function RatingSummary({ reviews }: { reviews: MiradReview[] }) {
  const average = getAverageRating(reviews)
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-brand bg-primary-50 px-4 py-3">
      <Stars rating={average} size="lg" />
      <span className="text-lg font-bold text-primary-900">{average.toFixed(1)}</span>
      <span className="text-sm text-primary-700">
        من 5 — {reviews.length} {reviews.length === 1 ? "تقييم" : "تقييمات"}
      </span>
    </div>
  )
}
