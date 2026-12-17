/**
 * /api/orders
 * POST عام: حفظ طلب جديد من صفحة الدفع (مع ملف العميلة) في Neon.
 * GET إداري: كل الطلبات مع بنودها للوحة التحكم.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery, isDatabaseConfigured } from "@/lib/db/runtime"
import { enforceRateLimit } from "@/lib/cache/rate-limit"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { saveOrderRow, upsertCustomerRow } from "@/lib/db/order-writes"
import { expectedShippingAmount, loadBrandShippingSettings } from "@/lib/shipping/server"
import { rowToOrderRecord, type OrderItemRow, type OrderRow } from "@/lib/db/mappers"
import type { CustomerProfile, OrderRecord } from "@/lib/checkout/orders"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = { order?: OrderRecord; customer?: CustomerProfile; brand_id?: string }

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    // رسالة للعميلة بلغة واضحة دون مصطلحات تقنية، والتفصيل في سجل الخادم فقط.
    console.error("[orders] database is not configured")
    return jsonError(
      "تعذّر استلام الطلب الآن. طلبك محفوظ على جهازك: أعيدي المحاولة بعد لحظات أو أرسليه عبر واتساب وسنؤكده لك.",
      503,
    )
  }
  const body = await readJsonBody<Body>(request)
  const order = body?.order
  if (!order || typeof order.order_number !== "string" || !Array.isArray(order.items)) {
    return jsonError("بيانات الطلب غير مكتملة.")
  }
  // حد المعدل لكل عميلة (هاتف) لا لكل IP فقط: شبكات الموبايل والتابلت
  // تشترك في عنوان IP واحد، فيجب ألا يحجب طلب عميلة طلبات الأخريات.
  const limited = await enforceRateLimit(
    request,
    "orders",
    120,
    600,
    (order.customer_phone ?? "").trim() || undefined,
  )
  if (limited) return limited
  if (order.brand_id !== "mirad" && order.brand_id !== "dreyyoo") {
    return jsonError("علامة تجارية غير معروفة.", 403)
  }
  // العزل: لا تُجمع بنود من براندين مختلفين في طلب واحد.
  for (const line of order.items) {
    if (line.brand_id && line.brand_id !== order.brand_id) {
      return jsonError("لا يمكن جمع منتجات من براندين مختلفين في طلب واحد.", 403)
    }
  }
  if (order.items.length === 0) return jsonError("لا يمكن حفظ طلب بدون بنود.")
  if (order.items.length > 100) return jsonError("عدد بنود الطلب كبير جداً.")
  if (!order.customer_phone?.trim()) return jsonError("رقم هاتف العميلة مطلوب.")
  if ((order.customer_name_ar ?? "").trim().length > 120) return jsonError("اسم العميلة طويل جداً.")
  if ((order.address_detail ?? "").length > 500) return jsonError("العنوان طويل جداً.")
  if ((order.notes_ar ?? "").length > 1000) return jsonError("الملاحظات طويلة جداً.")
  if ((order.province ?? "").length > 80 || (order.city ?? "").length > 80) {
    return jsonError("بيانات المكان غير صالحة.")
  }

  // التحقق من البنود والأسعار
  let itemsSubtotal = 0
  for (const line of order.items) {
    const quantity = Number(line.quantity)
    const unitPrice = Number(line.unitPrice)
    const lineTotal = Number(line.lineTotal)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return jsonError("كمية بند غير صالحة.")
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) return jsonError("سعر بند غير صالح.")
    if (!Number.isFinite(lineTotal) || Math.abs(lineTotal - unitPrice * quantity) > 1) {
      return jsonError("إجمالي بند غير متسق.")
    }
    itemsSubtotal += unitPrice * quantity
  }
  if (Math.abs(itemsSubtotal - Number(order.subtotal)) > 1) {
    return jsonError("المجموع الفرعي غير متسق مع بنود الطلب.")
  }

  const discount = Number(order.discount_amount)
  const shippingAmount = Number(order.shipping_amount)
  if (!Number.isFinite(discount) || discount < 0 || discount > Number(order.subtotal) + 1) {
    return jsonError("قيمة الخصم غير صالحة.")
  }
  if (!Number.isFinite(shippingAmount) || shippingAmount < 0) {
    return jsonError("قيمة الشحن غير صالحة.")
  }

  const physicalLines = order.items.filter(
    (line) =>
      line.section !== "online-programs" && !/^DREYYOO-PROGRAM/i.test(line.sku ?? ""),
  )
  const programOnly = physicalLines.length === 0
  if (programOnly && shippingAmount !== 0) {
    return jsonError("البرامج الأونلاين لا تتطلب شحن محافظات.")
  }

  // تحقق خادمي من الشحن بحسب المحافظة (العناصر المادية فقط).
  if (!programOnly) {
    if (!order.province?.trim()) return jsonError("المحافظة مطلوبة لطلبات الشحن.")
    const shippingSettings = await loadBrandShippingSettings(order.brand_id)
    const expectedShipping = expectedShippingAmount({
      province: order.province,
      physicalSubtotal: physicalLines.reduce(
        (sum, line) => sum + Number(line.unitPrice) * Number(line.quantity),
        0,
      ),
      hasFreeShippingItem: physicalLines.some((line) => Boolean(line.freeShipping)),
      settings: shippingSettings,
    })
    if (expectedShipping === null) return jsonError("المحافظة غير معروفة.")
    if (Math.abs(shippingAmount - expectedShipping) > 1) {
      return jsonError("سعر الشحن لا يطابق المحافظة المحددة. حدّثي الصفحة وحاولي مرة أخرى.")
    }
  }

  // تحقق الكوبون والخصم
  if (order.coupon_code) {
    const couponRows = await dbQuery<{
      type: string
      value: number
      min_order_amount: number | null
      max_uses: number | null
      uses_count: number
      is_active: number | boolean
      expires_at: string | null
    }>(
      `SELECT type, value, min_order_amount, max_uses, uses_count, is_active, expires_at
       FROM coupons WHERE brand_id = $1 AND upper(code) = upper($2) LIMIT 1`,
      [order.brand_id, order.coupon_code],
    )
    const coupon = couponRows[0]
    if (!coupon || !(coupon.is_active === true || coupon.is_active === 1)) {
      return jsonError("الكوبون غير صالح.")
    }
    if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
      return jsonError("انتهت صلاحية الكوبون.")
    }
    if (coupon.min_order_amount !== null && Number(order.subtotal) < Number(coupon.min_order_amount)) {
      return jsonError("الكوبون لا ينطبق على مبلغ هذا الطلب.")
    }
    if (coupon.max_uses !== null && Number(coupon.uses_count) >= Number(coupon.max_uses)) {
      return jsonError("انتهى عدد مرات استخدام الكوبون.")
    }
    const rawDiscount =
      coupon.type === "percentage"
        ? Math.round((Number(order.subtotal) * Number(coupon.value)) / 100)
        : Number(coupon.value)
    const expectedDiscount = Math.max(
      0,
      Math.min(rawDiscount, Number(order.subtotal)),
    )
    if (Math.abs(discount - expectedDiscount) > 1) {
      return jsonError("قيمة الخصم غير متطابقة مع الكوبون.")
    }
  } else if (discount > 0) {
    return jsonError("لا يمكن تطبيق خصم بدون كوبون صالح.")
  }

  const expectedTotal = Number(order.subtotal) - discount + shippingAmount
  if (
    !Number.isFinite(expectedTotal) ||
    Math.abs(expectedTotal - Number(order.total_amount)) > 1
  ) {
    return jsonError("إجمالي الطلب غير متسق مع المجموع والخصم والشحن.")
  }

  try {
    // إعادة إرسال نفس الطلب لا تضاعف آثار المخزون أو الكوبون.
    const existing = await dbQuery<{ id: number }>(
      `SELECT id FROM orders WHERE brand_id = $1 AND order_number = $2 LIMIT 1`,
      [order.brand_id, order.order_number],
    )
    const isNewOrder = existing.length === 0
    const orderId = await saveOrderRow(order)

    if (isNewOrder) {
      // خطوات ثانوية بعد حفظ الطلب: لا يجوز أن تُحوّل نجاح الحفظ إلى فشل للعميلة.
      // عدّاد الكوبون في قاعدة البيانات (بحد أقصى الاستخدامات إن وُجد).
      if (order.coupon_code) {
        try {
          await dbMutate(
            `UPDATE coupons SET uses_count = uses_count + 1, updated_at = now()
             WHERE brand_id = $1 AND upper(code) = upper($2)
               AND (max_uses IS NULL OR uses_count < max_uses)`,
            [order.brand_id, order.coupon_code],
          )
        } catch {
          // الطلب محفوظ؛ عدّاد الكوبون يُصحح لاحقاً.
        }
      }
      // خصم المخزون من صف الكتالوج المطابق للـ SKU (مرة واحدة لكل طلب جديد).
      for (const line of order.items) {
        if (!line.sku) continue
        const quantity = Math.max(0, Math.floor(Number(line.quantity) || 0))
        if (quantity === 0) continue
        try {
          await dbMutate(
            `UPDATE catalog_items
             SET stock_quantity = GREATEST(0, stock_quantity - $3),
                 is_available = CASE WHEN stock_quantity - $3 <= 0 THEN 0 ELSE is_available END,
                 updated_at = now()
             WHERE brand_id = $1 AND sku = $2`,
            [order.brand_id, line.sku, quantity],
          )
        } catch {
          // الطلب محفوظ؛ المخزون يُصحح لاحقاً.
        }
      }
    }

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
