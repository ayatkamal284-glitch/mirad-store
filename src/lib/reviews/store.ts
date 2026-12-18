import { useCallback, useEffect, useMemo, useState } from "react"
import { postJson } from "@/lib/api/client"
import type { MiradReview } from "@/lib/catalog/mirad"

export const REVIEWS_UPDATED_EVENT = "mirad:reviews-updated"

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

export async function fetchAllReviews(): Promise<StoreReview[]> {
  try {
    const res = await fetch("/api/reviews", { cache: "no-store" })
    if (!res.ok) return []
    const data = (await res.json()) as { reviews?: StoreReview[] }
    return Array.isArray(data.reviews) ? data.reviews : []
  } catch {
    return []
  }
}

export async function addPendingReview(input: {
  itemId: number
  itemName: string
  name: string
  rating: 1 | 2 | 3 | 4 | 5
  comment: string
}): Promise<boolean> {
  const ok = await postJson("/api/reviews", {
    action: "submit",
    review: input,
  })
  if (ok && typeof window !== "undefined") {
    window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT))
  }
  return ok
}

export async function approveReview(id: string): Promise<boolean> {
  const ok = await postJson("/api/reviews", { action: "approve", id })
  if (ok && typeof window !== "undefined") {
    window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT))
  }
  return ok
}

export async function rejectReview(id: string): Promise<boolean> {
  const ok = await postJson("/api/reviews", { action: "reject", id })
  if (ok && typeof window !== "undefined") {
    window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT))
  }
  return ok
}

export async function deleteReview(id: string): Promise<boolean> {
  const ok = await postJson("/api/reviews", { action: "delete", id })
  if (ok && typeof window !== "undefined") {
    window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT))
  }
  return ok
}

export async function setReviewFeatured(id: string, featured: boolean): Promise<boolean> {
  const ok = await postJson("/api/reviews", { action: "feature", id, featured })
  if (ok && typeof window !== "undefined") {
    window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT))
  }
  return ok
}

export async function toggleReviewFeatured(
  id: string,
  currentFeatured: boolean,
): Promise<boolean> {
  return setReviewFeatured(id, !currentFeatured)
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

export function useStoreReviews(): {
  reviews: StoreReview[]
  ready: boolean
  refresh: () => Promise<void>
} {
  const [reviews, setReviews] = useState<StoreReview[]>([])
  const [ready, setReady] = useState(false)

  const refresh = useCallback(async () => {
    const list = await fetchAllReviews()
    setReviews(list)
    setReady(true)
  }, [])

  useEffect(() => {
    void refresh()
    window.addEventListener(REVIEWS_UPDATED_EVENT, refresh)
    return () => {
      window.removeEventListener(REVIEWS_UPDATED_EVENT, refresh)
    }
  }, [refresh])

  return { reviews, ready, refresh }
}

export async function getApprovedReviewsForItem(itemId: number): Promise<MiradReview[]> {
  const list = await fetchAllReviews()
  return list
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
