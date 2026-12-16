/**
 * GET /api/admin/bootstrap
 * يغذّي ذاكرة لوحة التحكم المحلية (localStorage) بالطلبات والعميلات
 * والتقييمات من Neon بعد تسجيل الدخول. يتطلب جلسة مشرفة صالحة.
 */
import { authorize } from "@/lib/auth/server"
import { apiError } from "@/lib/api/server"
import { dbQuery } from "@/lib/db/runtime"
import {
  rowToCustomerProfile,
  rowToOrderRecord,
  rowToStoreReview,
  type CustomerRow,
  type OrderItemRow,
  type OrderRow,
  type ReviewRow,
} from "@/lib/db/mappers"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const { admin, response } = await authorize("view_dashboard", request)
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
    const customers = await dbQuery<CustomerRow>(
      `SELECT * FROM customers WHERE brand_id = $1 ORDER BY last_order_at DESC NULLS LAST LIMIT 500`,
      [brand],
    )

    let reviews: ReviewRow[] = []
    if (admin?.role === "super_admin") {
      reviews = await dbQuery<ReviewRow>(
        `SELECT r.*, c.name_ar AS item_name, u.full_name_ar AS user_name
         FROM reviews r
         LEFT JOIN catalog_items c ON c.id = r.catalog_item_id
         LEFT JOIN users u ON u.id = r.user_id
         WHERE r.brand_id = $1
         ORDER BY r.created_at DESC LIMIT 500`,
        [brand],
      )
    }

    const grouped = new Map<number, OrderItemRow[]>()
    for (const item of items) {
      const list = grouped.get(item.order_id) ?? []
      list.push(item)
      grouped.set(item.order_id, list)
    }

    return Response.json({
      brand,
      orders: orders.map((order) => rowToOrderRecord(order, grouped.get(order.id) ?? [])),
      customers: customers.map(rowToCustomerProfile),
      reviews: reviews.map(rowToStoreReview),
    })
  } catch (error) {
    return apiError(error)
  }
}
