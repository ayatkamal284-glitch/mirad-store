/**
 * كتابة الطلبات والعميلات في Neon — تُستخدم من مسارات /api/orders و/api/customers.
 * كل الصفوف تحمل brand_id الصريح (mirad أو dreyyoo) لعزل البراندين.
 */
import { dbMutate, dbQuery, dbTransaction } from "@/lib/db/runtime"
import type { CustomerProfile, OrderRecord } from "@/lib/checkout/orders"

function brandOf(value: string | null | undefined): "mirad" | "dreyyoo" {
  return value === "dreyyoo" ? "dreyyoo" : "mirad"
}

export async function upsertCustomerRow(customer: CustomerProfile): Promise<void> {
  const phone = customer.phone?.trim()
  if (!phone) return
  const brand = brandOf(customer.brand_id)
  const digits = phone.replace(/[^0-9]/g, "").slice(-10)

  // الإحصاءات تُحسب في JS: SQLite في D1 لا يدعم regexp_replace ولا الفلاتر على التجميع.
  const brandOrders = await dbQuery<{
    order_number: string | null
    total_amount: number | string | null
    created_at: string | null
    customer_phone: string | null
  }>(
    `SELECT order_number, total_amount, created_at, customer_phone
     FROM orders WHERE brand_id = $1`,
    [brand],
  )
  const mine = brandOrders.filter(
    (order) =>
      (order.customer_phone ?? "").replace(/[^0-9]/g, "").slice(-10) === digits,
  )
  const ordersCount = mine.length
  const totalSpent = mine.reduce((sum, order) => sum + Number(order.total_amount || 0), 0)
  const dates = mine
    .map((order) => order.created_at)
    .filter((value): value is string => Boolean(value))
    .sort()
  const firstOrderAt = dates[0] ?? null
  const lastOrderAt = dates[dates.length - 1] ?? null
  const orderNumbers = [...mine]
    .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))
    .map((order) => order.order_number)
    .filter((value): value is string => Boolean(value))

  await dbMutate(
    `INSERT INTO customers
      (brand_id, phone, name, email, province, city, address_detail,
       orders_count, total_spent, first_order_at, last_order_at, order_numbers, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
     ON CONFLICT (brand_id, phone) DO UPDATE SET
       name = EXCLUDED.name,
       email = COALESCE(NULLIF(EXCLUDED.email, ''), customers.email),
       province = COALESCE(NULLIF(EXCLUDED.province, ''), customers.province),
       city = COALESCE(NULLIF(EXCLUDED.city, ''), customers.city),
       address_detail = COALESCE(NULLIF(EXCLUDED.address_detail, ''), customers.address_detail),
       orders_count = EXCLUDED.orders_count,
       total_spent = EXCLUDED.total_spent,
       first_order_at = EXCLUDED.first_order_at,
       last_order_at = EXCLUDED.last_order_at,
       order_numbers = EXCLUDED.order_numbers,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
    [
      brand,
      phone,
      customer.name || "عميلة المتجر",
      customer.email || "",
      customer.province || "",
      customer.city || "",
      customer.address_detail || "",
      ordersCount,
      totalSpent,
      firstOrderAt,
      lastOrderAt,
      JSON.stringify(orderNumbers),
    ],
  )
}

/** يحفظ الطلب وبنوده معاً في معاملة واحدة (idempotent على brand_id + order_number). يعيد معرّف الصف. */
export async function saveOrderRow(order: OrderRecord): Promise<number> {
  const brand = brandOf(order.brand_id)
  const queries: Array<{ text: string; params?: unknown[] }> = [
    {
      text: `INSERT INTO orders
        (order_number, brand_id, status, payment_method, payment_status,
         subtotal, discount_amount, shipping_amount, total_amount,
         province, city, address_detail, customer_name_ar, customer_phone,
         customer_email, notes_ar, coupon_code, payment_reference, receipt_url,
         created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, NULL, $19, $20)
       ON CONFLICT (brand_id, order_number) DO UPDATE SET
         status = EXCLUDED.status, payment_method = EXCLUDED.payment_method,
         payment_status = EXCLUDED.payment_status, subtotal = EXCLUDED.subtotal,
         discount_amount = EXCLUDED.discount_amount, shipping_amount = EXCLUDED.shipping_amount,
         total_amount = EXCLUDED.total_amount, province = EXCLUDED.province,
         city = EXCLUDED.city, address_detail = EXCLUDED.address_detail,
         customer_name_ar = EXCLUDED.customer_name_ar, customer_phone = EXCLUDED.customer_phone,
         customer_email = EXCLUDED.customer_email, notes_ar = EXCLUDED.notes_ar,
         coupon_code = EXCLUDED.coupon_code, payment_reference = EXCLUDED.payment_reference,
         updated_at = now()
       RETURNING id`,
      params: [
        order.order_number,
        brand,
        order.status,
        order.payment_method,
        order.payment_status,
        order.subtotal,
        order.discount_amount,
        order.shipping_amount,
        order.total_amount,
        order.province,
        order.city,
        order.address_detail,
        order.customer_name_ar,
        order.customer_phone,
        order.customer_email,
        order.notes_ar,
        order.coupon_code,
        order.payment_reference,
        order.created_at,
        order.updated_at,
      ],
    },
    {
      text: `DELETE FROM order_items
             WHERE order_id = (SELECT id FROM orders WHERE brand_id = $1 AND order_number = $2)`,
      params: [brand, order.order_number],
    },
    ...order.items.map((line) => ({
      text: `INSERT INTO order_items
        (order_id, brand_id, catalog_item_id, item_type, name_ar, variant_id,
         variant_label, sku, unit_price, quantity, line_total, free_shipping, section)
       VALUES (
         (SELECT id FROM orders WHERE brand_id = $1 AND order_number = $2),
         $3,
         (SELECT id FROM catalog_items WHERE brand_id = $3 AND sku = $6 LIMIT 1),
         $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      params: [
        brand,
        order.order_number,
        brandOf(line.brand_id ?? brand),
        line.type,
        line.name,
        line.variantId,
        line.variantLabel,
        line.sku,
        line.unitPrice,
        line.quantity,
        line.lineTotal,
        line.freeShipping ? 1 : 0,
        line.section ?? null,
      ],
    })),
  ]

  const results = await dbTransaction<{ id: number }>(queries)
  const orderId = results[0]?.[0]?.id
  if (!orderId) throw new Error("تعذّر حفظ الطلب.")
  return orderId
}
