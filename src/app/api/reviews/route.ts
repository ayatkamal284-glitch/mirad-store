/**
 * /api/reviews
 * POST عام: إرسال تقييم جديد (يبقى بانتظار المراجعة).
 * POST إداري: اعتماد/رفض/حذف/تمييز تقييم — Super Admin فقط.
 * GET إداري: كل التقييمات بما فيها المعلّقة.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery, isDatabaseConfigured } from "@/lib/db/runtime"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"
import { enforceRateLimit } from "@/lib/cache/rate-limit"
import { rowToStoreReview, type ReviewRow } from "@/lib/db/mappers"
import type { StoreReview } from "@/lib/reviews/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = {
  action?: "submit" | "approve" | "reject" | "delete" | "feature"
  review?: Partial<StoreReview> & { itemId?: number; itemName?: string; brand?: string; comment?: string; name?: string; rating?: number }
  id?: string
  featured?: boolean
}

const REVIEW_SELECT = `SELECT r.*, c.name_ar AS item_name, u.full_name_ar AS user_name
  FROM reviews r
  LEFT JOIN catalog_items c ON c.id = r.catalog_item_id
  LEFT JOIN users u ON u.id = r.user_id`

async function resolveReviewId(id: string | undefined, review?: Body["review"]): Promise<number | null> {
  const direct = id?.match(/^db-(\d+)$/)
  if (direct) return Number(direct[1])
  if (!review?.itemId || !review.comment) return null
  const rows = await dbQuery<{ id: number }>(
    `SELECT id FROM reviews
     WHERE catalog_item_id = $1 AND comment_ar = $2
     ORDER BY id DESC LIMIT 1`,
    [review.itemId, review.comment],
  )
  return rows[0]?.id ?? null
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return jsonError("قاعدة البيانات غير مربوطة على هذا النشر بعد.", 503)
  }
  const body = await readJsonBody<Body>(request)
  const action = body?.action ?? "submit"

  try {
    if (action === "submit") {
      const limited = await enforceRateLimit(request, "reviews", 10, 600)
      if (limited) return limited
      const review = body?.review
      const itemId = Number(review?.itemId)
      const comment = (review?.comment ?? "").trim()
      const name = (review?.name ?? "").trim().slice(0, 80) || "عميلة المتجر"
      const rating = Math.max(1, Math.min(5, Math.round(Number(review?.rating) || 5)))
      if (!Number.isFinite(itemId) || itemId <= 0) return jsonError("الصنف غير صالح.")
      if (comment.length < 3 || comment.length > 2000) {
        return jsonError("نص التقييم يجب أن يكون بين 3 و2000 حرف.")
      }
      const itemName = (review?.itemName ?? "").trim()
      const brandHint =
        review?.brand === "dreyyoo" || review?.brand === "mirad" ? review.brand : null

      let items = await dbQuery<{ id: number; brand_id: string }>(
        `SELECT id, brand_id FROM catalog_items WHERE id = $1 LIMIT 1`,
        [itemId],
      )

      if (!items[0] && itemName) {
        items = brandHint
          ? await dbQuery<{ id: number; brand_id: string }>(
              `SELECT id, brand_id FROM catalog_items
               WHERE brand_id = $1 AND (name_ar = $2 OR name_ar LIKE $3)
               ORDER BY CASE WHEN name_ar = $2 THEN 0 ELSE 1 END, id ASC
               LIMIT 1`,
              [brandHint, itemName, `%${itemName}%`],
            )
          : await dbQuery<{ id: number; brand_id: string }>(
              `SELECT id, brand_id FROM catalog_items
               WHERE name_ar = $1 OR name_ar LIKE $2
               ORDER BY CASE WHEN name_ar = $1 THEN 0 ELSE 1 END, id ASC
               LIMIT 1`,
              [itemName, `%${itemName}%`],
            )
      }

      if (!items[0]) return jsonError("الصنف غير موجود في الكتالوج.", 404)
      const resolvedItemId = items[0].id
      const brand = items[0].brand_id === "dreyyoo" ? "dreyyoo" : "mirad"

      const rows = await dbMutate<ReviewRow>(
        `INSERT INTO reviews
          (brand_id, catalog_item_id, author_name, rating, comment_ar,
           is_approved, is_featured, status, source)
         VALUES ($5, $1, $2, $3, $4, 0, 0, 'pending', 'submission')
         RETURNING *, NULL::text AS item_name, NULL::text AS user_name`,
        [resolvedItemId, name, rating, comment, brand],
      )
      await invalidateStorefrontCache(brand)
      return Response.json({ ok: true, review: rows[0] ? rowToStoreReview(rows[0]) : null })
    }

    const { admin, response } = await authorize("manage_reviews", request)
    if (response) return response
    const reviewId = await resolveReviewId(body?.id, body?.review)
    if (!reviewId) return jsonError("التقييم غير موجود.", 404)
    // التقييم يخص برانداً واحداً: نقرأه لنُبطل كاشه فقط ونسجّل العملية باسمه.
    const reviewBrandRows = await dbQuery<{ brand_id: string }>(
      `SELECT brand_id FROM reviews WHERE id = $1 LIMIT 1`,
      [reviewId],
    )
    const reviewBrand = reviewBrandRows[0]?.brand_id === "dreyyoo" ? "dreyyoo" : "mirad"
    const actionLabels: Record<string, string> = {
      approve: "اعتماد تقييم",
      reject: "رفض تقييم",
      delete: "حذف تقييم",
      feature: "تمييز تقييم",
    }

    if (action === "approve") {
      await dbMutate(
        `UPDATE reviews SET status = 'approved', is_approved = 1, updated_at = now() WHERE id = $1`,
        [reviewId],
      )
    } else if (action === "reject") {
      await dbMutate(
        `UPDATE reviews SET status = 'rejected', is_approved = 0, is_featured = 0, updated_at = now() WHERE id = $1`,
        [reviewId],
      )
    } else if (action === "delete") {
      await dbMutate(`DELETE FROM reviews WHERE id = $1`, [reviewId])
    } else if (action === "feature") {
      await dbMutate(
        `UPDATE reviews SET is_featured = $2, updated_at = now()
         WHERE id = $1 AND status = 'approved'`,
        [reviewId, body?.featured ? 1 : 0],
      )
    } else {
      return jsonError("عملية غير معروفة.")
    }
    await invalidateStorefrontCache(reviewBrand)
    await logAdminActivity({
      brand: reviewBrand,
      actor: admin?.email,
      action: actionLabels[action] ?? action,
      target: `تقييم #${reviewId}${action === "feature" ? (body?.featured ? " - تمييز" : " - إلغاء تمييز") : ""}`,
    })
    return Response.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}

export async function GET(request: Request) {
  const { response } = await authorize("manage_reviews", request)
  if (response) return response
  try {
    const rows = await dbQuery<ReviewRow>(`${REVIEW_SELECT} ORDER BY r.created_at DESC LIMIT 500`)
    return Response.json({ reviews: rows.map(rowToStoreReview) })
  } catch (error) {
    return apiError(error)
  }
}
