/**
 * /api/admin/page-content
 * حفظ أو استعادة نصوص صفحات المتجر (Live Editor). Super Admin فقط.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate } from "@/lib/db/neon"
import { invalidateStorefrontCache } from "@/lib/cache/redis"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = { page?: string; values?: Record<string, string>; reset?: boolean }

const PAGE_KEYS = ["home", "products", "packages", "about", "contact", "policies"]

export async function PUT(request: Request) {
  const { response } = await authorize("manage_live_editor", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  const page = body?.page ?? ""
  if (!PAGE_KEYS.includes(page)) return jsonError("صفحة غير معروفة.")

  try {
    await dbMutate(`DELETE FROM page_content WHERE brand_id = 'mirad' AND page_key = $1`, [page])
    if (body?.reset) {
      await invalidateStorefrontCache()
      return Response.json({ ok: true })
    }

    const values = body?.values ?? {}
    for (const [field, value] of Object.entries(values)) {
      if (typeof value !== "string" || !value.trim()) continue
      await dbMutate(
        `INSERT INTO page_content (brand_id, page_key, field_key, value_ar)
         VALUES ('mirad', $1, $2, $3)
         ON CONFLICT (brand_id, page_key, field_key)
         DO UPDATE SET value_ar = EXCLUDED.value_ar, updated_at = now()`,
        [page, field, value],
      )
    }
    await invalidateStorefrontCache()
    return Response.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
