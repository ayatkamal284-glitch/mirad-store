/**
 * POST /api/orders/status
 * تحديث حالة الطلب و/أو بيانات الشحن (شركة الشحن، رقم التتبع، ملاحظات التوصيل).
 * Super Admin وModerator، ومقيّد ببراند الطلب.
 *
 * - الانتقالات مفحوصة: لا قفزات غير منطقية ولا تكرار للحالة نفسها.
 * - «تم التسليم» يحوّل الدفع إلى «مدفوع» في نفس العملية.
 * - كل تحديث يُسجَّل في admin_audit_log ويُبطل كاش البراند المعني فقط.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery } from "@/lib/db/runtime"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"
import { canTransitionOrderStatus } from "@/lib/admin/order-status"
import type { OrderStatus } from "@/lib/checkout/orders"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]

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

  const status = body?.status && STATUSES.includes(body.status as OrderStatus)
    ? (body.status as OrderStatus)
    : null
  const hasMeta =
    body?.shipping_company !== undefined ||
    body?.tracking_number !== undefined ||
    body?.delivery_notes !== undefined
  if (!status && !hasMeta) return jsonError("لا يوجد ما يُحدَّث.")

  try {
    const currentRows = await dbQuery<{ status: string; payment_status: string }>(
      `SELECT status, payment_status FROM orders WHERE brand_id = $1 AND order_number = $2 LIMIT 1`,
      [brand, orderNumber],
    )
    const current = currentRows[0]
    if (!current) return jsonError("الطلب غير موجود.", 404)

    const currentStatus: OrderStatus = STATUSES.includes(current.status as OrderStatus)
      ? (current.status as OrderStatus)
      : "pending"
    if (status) {
      if (status === currentStatus) {
        return jsonError("الطلب في هذه الحالة بالفعل، لا يوجد تغيير.", 409)
      }
      if (!canTransitionOrderStatus(currentStatus, status)) {
        return jsonError("انتقال الحالة غير مسموح من حالة الطلب الحالية.", 409)
      }
    }

    const rows = await dbMutate<{ id: number }>(
      `UPDATE orders SET
         status = COALESCE($1, status),
         payment_status = CASE WHEN $1 = 'delivered' THEN 'paid' ELSE payment_status END,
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
      target: `${orderNumber}: ${currentStatus} إلى ${status ?? "بيانات الشحن والتتبع"}`,
    })
    if (status === "delivered" && current.payment_status !== "paid") {
      await logAdminActivity({
        brand,
        actor: admin?.email,
        action: "تحويل الدفع تلقائياً",
        target: `${orderNumber}: ${current.payment_status} إلى paid بعد التسليم`,
      })
    }
    return Response.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
