/**
 * /api/orders
 * POST عام: حفظ طلب جديد من صفحة الدفع (مع ملف العميلة) في Neon.
 * GET إداري: كل الطلبات مع بنودها للوحة التحكم.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbQuery, isDatabaseConfigured } from "@/lib/db/neon"
import { enforceRateLimit } from "@/lib/cache/rate-limit"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { saveOrderRow, upsertCustomerRow } from "@/lib/db/order-writes"
import { rowToOrderRecord, type OrderItemRow, type OrderRow } from "@/lib/db/mappers"
import type { CustomerProfile, OrderRecord } from "@/lib/checkout/orders"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = { order?: OrderRecord; customer?: CustomerProfile; brand_id?: string }

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return jsonError("قاعدة البيانات غير مربوطة على هذا النشر بعد.", 503)
  }
  const limited = await enforceRateLimit(request, "orders", 10, 600)
  if (limited) return limited

  const body = await readJsonBody<Body>(request)
  const order = body?.order
  if (!order || typeof order.order_number !== "string" || !Array.isArray(order.items)) {
    return jsonError("بيانات الطلب غير مكتملة.")
  }
  if (order.brand_id !== "mirad" && order.brand_id !== "dreyyoo") {
    return jsonError("علامة تجارية غير معروفة.", 403)
  }
  if (order.items.length === 0) return jsonError("لا يمكن حفظ طلب بدون بنود.")
  if (!order.customer_phone?.trim()) return jsonError("رقم هاتف العميلة مطلوب.")
  const programOnly = order.items.every(
    (line) =>
      line.section === "online-programs" || /^DREYYOO-PROGRAM/i.test(line.sku ?? ""),
  )
  if (programOnly && Number(order.shipping_amount) !== 0) {
    return jsonError("البرامج الأونلاين لا تتطلب شحن محافظات.")
  }
  const expectedTotal =
    Number(order.subtotal) - Number(order.discount_amount) + Number(order.shipping_amount)
  if (
    !Number.isFinite(expectedTotal) ||
    Math.abs(expectedTotal - Number(order.total_amount)) > 1
  ) {
    return jsonError("إجمالي الطلب غير متسق مع المجموع والخصم والشحن.")
  }

  try {
    const orderId = await saveOrderRow(order)
    if (body?.customer) {
      // ملف العميلة ثانوي: لا يُفشل الطلب إذا تعذّر تحديثه.
      try {
        await upsertCustomerRow({ ...body.customer, brand_id: body.customer.brand_id ?? order.brand_id })
      } catch {
        // تجاهل — الطلب نفسه محفوظ
      }
    }
    // طلب جديد = بيانات جديدة في اللوحة/المتجر: أبطلي كاش البراند فوراً.
    // الإبطال له مهلة داخلية ولا يرمي أخطاء، ولا يُفشل الاستجابة.
    await invalidateStorefrontCache(order.brand_id)
    return Response.json({
      ok: true,
      brand: order.brand_id,
      order_id: orderId,
      order_number: order.order_number,
    })
  } catch (error) {
    return apiError(error)
  }
}

export async function GET(request: Request) {
  const { response } = await authorize("view_orders", request)
  if (response) return response
  const brand = new URL(request.url).searchParams.get("brand") === "dreyyoo" ? "dreyyoo" : "mirad"
  try {
    const orders = await dbQuery<OrderRow>(
      `SELECT * FROM orders WHERE brand_id = $1 ORDER BY created_at DESC LIMIT 500`,
      [brand],
    )
    const items = await dbQuery<OrderItemRow>(
      `SELECT * FROM order_items
       WHERE order_id IN (SELECT id FROM orders WHERE brand_id = $1)
       ORDER BY id ASC`,
      [brand],
    )
    const grouped = new Map<number, OrderItemRow[]>()
    for (const item of items) {
      const list = grouped.get(item.order_id) ?? []
      list.push(item)
      grouped.set(item.order_id, list)
    }
    return Response.json({
      brand,
      orders: orders.map((order) => rowToOrderRecord(order, grouped.get(order.id) ?? [])),
    })
  } catch (error) {
    return apiError(error)
  }
}
