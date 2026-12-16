/**
 * POST /api/orders/payment-status
 * تحديث حالة الدفع — Super Admin وModerator (متابعة الطلبات).
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery } from "@/lib/db/neon"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const STATUSES = ["pending", "paid", "failed", "refunded"]

export async function POST(request: Request) {
  const { admin, response } = await authorize("update_order_status", request)
  if (response) return response
  const body = await readJsonBody<{ order_number?: string; payment_status?: string; brand_id?: string }>(request)
  const orderNumber = (body?.order_number ?? "").trim()
  const status = body?.payment_status ?? ""
  const brand = body?.brand_id === "dreyyoo" ? "dreyyoo" : "mirad"
  if (!orderNumber) return jsonError("رقم الطلب مطلوب.")
  if (!STATUSES.includes(status)) return jsonError("حالة الدفع غير صالحة.")

  try {
    const previousRows = await dbQuery<{ payment_status: string }>(
      `SELECT payment_status FROM orders WHERE brand_id = $1 AND order_number = $2 LIMIT 1`,
      [brand, orderNumber],
    )
    const rows = await dbMutate<{ id: number }>(
      `UPDATE orders SET payment_status = $1, updated_at = now()
       WHERE brand_id = $3 AND order_number = $2 RETURNING id`,
      [status, orderNumber, brand],
    )
    if (!rows[0]) return jsonError("الطلب غير موجود.", 404)
    await invalidateStorefrontCache(brand)
    await logAdminActivity({
      brand,
      actor: admin?.email,
      action: "تحديث حالة الدفع",
      target: `${orderNumber}: ${previousRows[0]?.payment_status ?? "غير معروفة"} إلى ${status}`,
    })
    return Response.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
