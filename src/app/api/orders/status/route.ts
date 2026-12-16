/**
 * POST /api/orders/status
 * تحديث حالة الطلب و/أو بيانات الشحن (شركة الشحن، رقم التتبع، ملاحظات التوصيل).
 * Super Admin وModerator، ومقيّد ببراند الطلب.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate } from "@/lib/db/neon"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]

type Body = {
  order_number?: string
  status?: string
  brand_id?: string
  shipping_company?: string
  tracking_number?: string
  delivery_notes?: string
}

const clean = (value: unknown, max = 200): string | null =>
  typeof value === "string" ? value.trim().slice(0, max) : null

export async function POST(request: Request) {
  const { admin, response } = await authorize("update_order_status", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  const orderNumber = (body?.order_number ?? "").trim()
  const brand = body?.brand_id === "dreyyoo" ? "dreyyoo" : "mirad"
  if (!orderNumber) return jsonError("رقم الطلب مطلوب.")

  const status = body?.status && STATUSES.includes(body.status) ? body.status : null
  const hasMeta =
    body?.shipping_company !== undefined ||
    body?.tracking_number !== undefined ||
    body?.delivery_notes !== undefined
  if (!status && !hasMeta) return jsonError("لا يوجد ما يُحدَّث.")

  try {
    const rows = await dbMutate<{ id: number }>(
      `UPDATE orders SET
         status = COALESCE($1, status),
         shipping_company = COALESCE($4, shipping_company),
         tracking_number = COALESCE($5, tracking_number),
         delivery_notes = COALESCE($6, delivery_notes),
         updated_at = now()
       WHERE brand_id = $3 AND order_number = $2
       RETURNING id`,
      [
        status,
        orderNumber,
        brand,
        clean(body?.shipping_company),
        clean(body?.tracking_number),
        clean(body?.delivery_notes, 500),
      ],
    )
    if (!rows[0]) return jsonError("الطلب غير موجود.", 404)
    await invalidateStorefrontCache(brand)
    await logAdminActivity({
      brand,
      actor: admin?.email,
      action: "تحديث الطلب",
      target: `${orderNumber} - ${status ?? "بيانات الشحن والتتبع"}`,
    })
    return Response.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
