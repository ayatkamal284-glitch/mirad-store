/**
 * مخزن التقييمات الموحّد — التقييمات الأساسية + تقييمات العميلات + قرارات المراجعة.
 *
 * كل تقييم يحمل حالة: pending (بانتظار المراجعة) أو approved (منشور)
 * أو rejected (مرفوض). التمييز «عرض في الصفحة الرئيسية» متاح للتقييمات
 * المنشورة فقط، ويظهر في مكوّن Testimonials بالواجهة.
 */

import { useEffect, useMemo, useState } from "react"
import { postJson } from "@/lib/api/client"
import { brandScopedKey, getActiveBrand } from "@/lib/brand/brand"
import { getMiradItem, miradReviews, type MiradReview } from "@/lib/catalog/mirad"

export const REVIEWS_STORAGE_KEY = "mirad_reviews"
export const REVIEWS_UPDATED_EVENT = "mirad:reviews-updated"
const LEGACY_PENDING_KEY = "mirad_pending_reviews"

export type ReviewStatus = "pending" | "approved" | "rejected"

export type StoreReview = {
  id: string
  itemId: number
  itemName: string
  name: string
  rating: 1 | 2 | 3 | 4 | 5
  comment: string
  date: string
  status: ReviewStatus
  isFeatured: boolean
  source: "seed" | "submission"
}

function isBrowser(): boolean {
  return typeof window !== "undefined"
}

function normalizeRating(value: unknown): 1 | 2 | 3 | 4 | 5 {
  const number = Number(value)
  if (number >= 5) return 5
  if (number <= 1) return 1
  return Math.round(number) as 1 | 2 | 3 | 4 | 5
}

function seedReviews(): StoreReview[] {
  // آراء البذر الأساسية لمِيرَاد فقط؛ DrEyYoO يبدأ فارغاً وتأتي آراؤه من قاعدة البيانات.
  if (getActiveBrand() !== "mirad") return []
  return miradReviews.map((review) => ({
    id: `seed-${review.id}`,
    itemId: review.itemId,
    itemName: getMiradItem(review.itemId)?.name ?? "",
    name: review.name,
    rating: review.rating,
    comment: review.comment,
    date: review.date,
    status: "approved",
    isFeatured: review.isFeatured,
    source: "seed",
  }))
}

function readLegacyPending(): StoreReview[] {
  if (!isBrowser()) return []
  // المفتاح القديم مشترك بلا براند، لذا يُنسب لمِيرَاد فقط.
  if (getActiveBrand() !== "mirad") return []
  try {
    const raw = window.localStorage.getItem(LEGACY_PENDING_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((entry) => entry && typeof entry === "object" && typeof entry.comment === "string")
      .map((entry, index) => ({
        id: `legacy-${index}-${String(entry.created_at ?? "")}`,
        itemId: Number(entry.itemId) || 0,
        itemName: typeof entry.itemName === "string" ? entry.itemName : "",
        name: typeof entry.name === "string" ? entry.name : "عميلة مِيرَاد",
        rating: normalizeRating(entry.rating),
        comment: String(entry.comment),
        date: String(entry.created_at ?? new Date().toISOString()).slice(0, 10),
        status: "pending" as ReviewStatus,
        isFeatured: false,
        source: "submission" as const,
      }))
  } catch {
    return []
  }
}

function writeReviews(reviews: StoreReview[]): void {
  if (!isBrowser()) return
  try {
    window.localStorage.setItem(brandScopedKey(REVIEWS_STORAGE_KEY), JSON.stringify(reviews))
    window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT))
  } catch {
    // تجاهل
  }
}

export function readReviews(): StoreReview[] {
  if (!isBrowser()) return seedReviews()
  try {
    const raw = window.localStorage.getItem(brandScopedKey(REVIEWS_STORAGE_KEY))
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (entry): entry is StoreReview =>
            Boolean(entry) && typeof entry === "object" && typeof entry.id === "string",
        )
      }
    }
    // أول قراءة: بذر التقييمات الأساسية + أي تقييمات قديمة بانتظار المراجعة
    const seeded = [...readLegacyPending(), ...seedReviews()]
    writeReviews(seeded)
    return seeded
  } catch {
    return seedReviews()
  }
}

/** إضافة تقييم جديد من العميلة — يبقى بانتظار المراجعة حتى تعتمده الإدارة. */
export function addPendingReview(input: {
  itemId: number
  itemName: string
  name: string
  rating: 1 | 2 | 3 | 4 | 5
  comment: string
}): StoreReview {
  const review: StoreReview = {
    id: `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    itemId: input.itemId,
    itemName: input.itemName,
    name: input.name,
    rating: input.rating,
    comment: input.comment,
    date: new Date().toISOString().slice(0, 10),
    status: "pending",
    isFeatured: false,
    source: "submission",
  }
  writeReviews([review, ...readReviews()])
  void postJson("/api/reviews", { action: "submit", review })
  return review
}

function mutate(id: string, updater: (review: StoreReview) => StoreReview): boolean {
  const reviews = readReviews()
  const index = reviews.findIndex((review) => review.id === id)
  if (index < 0) return false
  reviews[index] = updater(reviews[index])
  writeReviews(reviews)
  return true
}

export function approveReview(id: string): boolean {
  const ok = mutate(id, (review) => ({ ...review, status: "approved" }))
  if (ok) {
    const review = readReviews().find((entry) => entry.id === id)
    void postJson("/api/reviews", { action: "approve", id, review })
  }
  return ok
}

export function rejectReview(id: string): boolean {
  const ok = mutate(id, (review) => ({
    ...review,
    status: "rejected",
    isFeatured: false,
  }))
  if (ok) {
    const review = readReviews().find((entry) => entry.id === id)
    void postJson("/api/reviews", { action: "reject", id, review })
  }
  return ok
}

export function deleteReview(id: string): boolean {
  const reviews = readReviews()
  const review = reviews.find((entry) => entry.id === id)
  writeReviews(reviews.filter((entry) => entry.id !== id))
  void postJson("/api/reviews", { action: "delete", id, review })
  return true
}

/** تمييز/إلغاء تمييز تقييم منشور ليظهر في الصفحة الرئيسية. */
export function setReviewFeatured(id: string, featured: boolean): boolean {
  const ok = mutate(id, (review) =>
    review.status === "approved" ? { ...review, isFeatured: featured } : review,
  )
  if (ok) {
    const review = readReviews().find((entry) => entry.id === id)
    void postJson("/api/reviews", {
      action: "feature",
      id,
      review,
      featured: review?.isFeatured ?? false,
    })
  }
  return ok
}

export function toggleReviewFeatured(id: string): boolean {
  const review = readReviews().find((entry) => entry.id === id)
  if (!review) return false
  return setReviewFeatured(id, !review.isFeatured)
}

/** التقييمات المنشورة لصنف معيّن بصيغة مكوّن التفاصيل. */
export function getApprovedReviewsForItem(itemId: number): MiradReview[] {
  return readReviews()
    .filter((review) => review.itemId === itemId && review.status === "approved")
    .map((review, index) => ({
      id: index + 1,
      itemId: review.itemId,
      name: review.name,
      rating: review.rating,
      comment: review.comment,
      date: review.date,
      isFeatured: review.isFeatured,
    }))
}

/** التقييمات المميزة المنشورة للصفحة الرئيسية. */
export function getFeaturedApprovedReviews(): StoreReview[] {
  return readReviews().filter(
    (review) => review.status === "approved" && review.isFeatured,
  )
}

export type ReviewCounts = {
  total: number
  pending: number
  approved: number
  rejected: number
  featured: number
}

export function countReviews(reviews: StoreReview[]): ReviewCounts {
  return {
    total: reviews.length,
    pending: reviews.filter((review) => review.status === "pending").length,
    approved: reviews.filter((review) => review.status === "approved").length,
    rejected: reviews.filter((review) => review.status === "rejected").length,
    featured: reviews.filter(
      (review) => review.status === "approved" && review.isFeatured,
    ).length,
  }
}

/** حالة التقييمات التفاعلية في مكوّنات العميل. */
export function useStoreReviews(): { reviews: StoreReview[]; ready: boolean } {
  const [reviews, setReviews] = useState<StoreReview[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const sync = () => {
      setReviews(readReviews())
      setReady(true)
    }
    sync()
    window.addEventListener(REVIEWS_UPDATED_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(REVIEWS_UPDATED_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  return { reviews, ready }
}

/** تقييمات صنف واحد (منشورة) مع إعادة الحساب عند أي تعديل. */
export function useItemReviews(itemId: number): MiradReview[] {
  const { reviews } = useStoreReviews()
  return useMemo(
    () =>
      reviews
        .filter((review) => review.itemId === itemId && review.status === "approved")
        .map((review, index) => ({
          id: index + 1,
          itemId: review.itemId,
          name: review.name,
          rating: review.rating,
          comment: review.comment,
          date: review.date,
          isFeatured: review.isFeatured,
        })),
    [reviews, itemId],
  )
}
