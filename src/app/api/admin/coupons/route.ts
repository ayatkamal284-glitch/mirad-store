/**
 * /api/admin/coupons
 * إنشاء/تعديل/حذف كوبون في Neon. Super Admin فقط.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate } from "@/lib/db/runtime"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"
import type { CouponRule } from "@/lib/coupons/coupons"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = { action?: "save" | "delete"; coupon?: CouponRule; code?: string; brand?: string }

export async function POST(request: Request) {
  const { admin, response } = await authorize("manage_coupons", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  const brand = body?.brand === "dreyyoo" ? "dreyyoo" : "mirad"

  try {
    if (body?.action === "delete") {
      const code = (body.code ?? "").trim().toUpperCase()
      if (!code) return jsonError("كود الكوبون مطلوب.")
      await dbMutate(`DELETE FROM coupons WHERE brand_id = $2 AND code = $1`, [code, brand])
      await invalidateStorefrontCache(brand)
      await logAdminActivity({
        brand,
        actor: admin?.email,
        action: "حذف كوبون",
        target: code,
      })
      return Response.json({ ok: true })
    }

    const coupon = body?.coupon
    if (!coupon) return jsonError("بيانات الكوبون مطلوبة.")
    const code = coupon.code.trim().toUpperCase()
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return jsonError("كود الكوبون غير صالح.")
    const value = Number(coupon.value)
    if (!Number.isFinite(value) || value <= 0) return jsonError("قيمة الخصم غير صالحة.")
    if (coupon.type === "percentage" && value > 100) {
      return jsonError("نسبة الخصم لا يمكن أن تتجاوز 100%.")
    }

    await dbMutate(
      `INSERT INTO coupons
        (code, name_ar, type, value, min_order_amount, max_uses, is_active, expires_at, brand_id, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now())
       ON CONFLICT (brand_id, code) DO UPDATE SET
         name_ar = EXCLUDED.name_ar, type = EXCLUDED.type, value = EXCLUDED.value,
         min_order_amount = EXCLUDED.min_order_amount, max_uses = EXCLUDED.max_uses,
         is_active = EXCLUDED.is_active, expires_at = EXCLUDED.expires_at, updated_at = now()`,
      [
        code,
        coupon.nameAr || `كوبون ${code}`,
        coupon.type === "fixed" ? "fixed" : "percentage",
        value,
        coupon.minOrderAmount ?? null,
        coupon.maxUses ?? null,
        coupon.isActive ? 1 : 0,
        coupon.expiresAt ?? null,
        brand,
      ],
    )
    await invalidateStorefrontCache(brand)
    await logAdminActivity({
      brand,
      actor: admin?.email,
      action: "حفظ كوبون",
      target: `${code} - ${coupon.type === "fixed" ? "قيمة ثابتة" : "نسبة"} ${value}`,
    })
    return Response.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
