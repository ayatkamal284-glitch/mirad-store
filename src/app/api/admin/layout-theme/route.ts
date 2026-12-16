/**
 * /api/admin/layout-theme
 * حفظ شكل التخطيط المعتمد للبراند النشط في store_settings،
 * تسجيله في سجل التعديلات، وإبطال كاش ذلك البراند فقط.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate } from "@/lib/db/runtime"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const THEMES = ["theme1", "theme2", "theme3", "theme4", "theme5"]

export async function PUT(request: Request) {
  const { admin, response } = await authorize("manage_live_editor", request)
  if (response) return response
  const body = await readJsonBody<{ brand?: string; theme?: string }>(request)
  const brand = body?.brand === "dreyyoo" ? "dreyyoo" : "mirad"
  const theme = body?.theme ?? ""
  if (!THEMES.includes(theme)) return jsonError("شكل التخطيط غير معروف.")

  try {
    await dbMutate(
      `INSERT INTO store_settings (brand_id, key_name, value_json)
       VALUES ($1, 'layout_theme', $2::jsonb)
       ON CONFLICT (brand_id, key_name)
       DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = now()`,
      [brand, JSON.stringify(theme)],
    )
    await logAdminActivity({
      brand,
      actor: admin?.email,
      action: "تغيير شكل التخطيط",
      target: theme,
    })
    await invalidateStorefrontCache(brand)
    return Response.json({ ok: true, brand, theme })
  } catch (error) {
    return apiError(error)
  }
}
