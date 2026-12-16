/**
 * /api/admin/banners
 * حفظ بانر قسم واحد: من 1 إلى 10 صور، مدة التقليب بالثواني، والتشغيل التلقائي.
 * Super Admin فقط (صلاحية المحرر المباشر).
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate } from "@/lib/db/runtime"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"
import type { BannerConfig, BannerSlot } from "@/lib/store/banners"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = { slot?: BannerSlot; config?: BannerConfig; brand?: string }

const SLOTS: BannerSlot[] = ["home", "products", "packages", "about", "contact", "policies"]
const MAX_SLIDES = 10

export async function PUT(request: Request) {
  const { admin, response } = await authorize("manage_live_editor", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  const slot = body?.slot
  const config = body?.config
  const brand = body?.brand === "dreyyoo" ? "dreyyoo" : "mirad"
  if (!slot || !SLOTS.includes(slot)) return jsonError("القسم غير معروف.")
  if (!config || !Array.isArray(config.slides)) return jsonError("بيانات البانر غير مكتملة.")
  if (config.slides.length > MAX_SLIDES) {
    return jsonError(`الحد الأقصى ${MAX_SLIDES} صور للبانر الواحد.`)
  }
  const seconds = Math.max(1, Math.min(30, Math.round(Number(config.durationSeconds) || 5)))
  const slides = config.slides.filter(
    (slide) => typeof slide.image_url === "string" && slide.image_url.trim(),
  )

  try {
    await dbMutate(`DELETE FROM banners WHERE brand_id = $2 AND slot = $1`, [slot, brand])
    for (let index = 0; index < slides.length; index += 1) {
      const slide = slides[index]
      await dbMutate(
        `INSERT INTO banners
          (title_ar, description_ar, image_url, link_url, is_active, sort_order,
           carousel_duration, slot, alt_ar, auto_play, brand_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          slide.title?.trim() || "بانر",
          slide.subtitle ?? "",
          slide.image_url.trim(),
          slide.link_url?.trim() || null,
          slide.isActive === false ? 0 : 1,
          index,
          seconds * 1000,
          slot,
          slide.alt?.trim() || "بانر",
          config.autoPlay === false ? 0 : 1,
          brand,
        ],
      )
    }
    await invalidateStorefrontCache(brand)
    await logAdminActivity({
      brand,
      actor: admin?.email,
      action: "تحديث بانر قسم",
      target: `${slot} - ${slides.length} صورة`,
    })
    return Response.json({ ok: true, brand, count: slides.length, durationSeconds: seconds })
  } catch (error) {
    return apiError(error)
  }
}
