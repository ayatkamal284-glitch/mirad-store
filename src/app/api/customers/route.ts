/**
 * /api/customers
 * POST عام (من صفحة الدفع): تحديث ملف العميلة.
 * GET إداري: قائمة العميلات من قاعدة البيانات.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbQuery, isDatabaseConfigured } from "@/lib/db/runtime"
import { upsertCustomerRow } from "@/lib/db/order-writes"
import { rowToCustomerProfile, type CustomerRow } from "@/lib/db/mappers"
import { enforceRateLimit } from "@/lib/cache/rate-limit"
import type { CustomerProfile } from "@/lib/checkout/orders"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return jsonError("قاعدة البيانات غير مربوطة على هذا النشر بعد.", 503)
  }
  const body = await readJsonBody<{ customer?: CustomerProfile; brand_id?: string }>(request)
  if (!body?.customer?.phone) return jsonError("بيانات العميلة غير مكتملة.")
  const limited = await enforceRateLimit(request, "customers", 150, 600)
  if (limited) return limited
  const brand = body.brand_id === "dreyyoo" ? "dreyyoo" : body.customer.brand_id ?? "mirad"
  try {
    await upsertCustomerRow({ ...body.customer, brand_id: brand })
    return Response.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}

export async function GET(request: Request) {
  const { response } = await authorize("view_customers", request)
  if (response) return response
  const brand = new URL(request.url).searchParams.get("brand") === "dreyyoo" ? "dreyyoo" : "mirad"
  try {
    const rows = await dbQuery<CustomerRow>(
      `SELECT * FROM customers WHERE brand_id = $1 ORDER BY last_order_at DESC NULLS LAST LIMIT 500`,
      [brand],
    )
    return Response.json({ brand, customers: rows.map(rowToCustomerProfile) })
  } catch (error) {
    return apiError(error)
  }
}
