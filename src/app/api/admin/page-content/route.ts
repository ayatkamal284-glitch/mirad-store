/**
 * /api/admin/page-content
 * حفظ أو استعادة نصوص صفحات المتجر (Live Editor). Super Admin فقط.
 *
 * يقبل:
 * - { page, field, value }   حفظ حقل واحد (زر حفظ مستقل).
 * - { page, field, reset }   استعادة حقل واحد للافتراضي.
 * - { page, values }        حفظ مجموعة حقول مرة واحدة (توافق قديم).
 * - { page, reset }         استعادة الصفحة كاملة.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate } from "@/lib/db/neon"
import { invalidateStorefrontCache } from "@/lib/cache/redis"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = {
  page?: string
  field?: string
  value?: string
  values?: Record<string, string>
  reset?: boolean
}

const PAGE_KEYS = ["home", "products", "packages", "about", "contact", "policies", "site"]

async function deleteField(page: string, field: string): Promise<void> {
  await dbMutate(
    `DELETE FROM page_content WHERE brand_id = 'mirad' AND page_key = $1 AND field_key = $2`,
    [page, field],
  )
}

async function upsertField(page: string, field: string, value: string): Promise<void> {
  await dbMutate(
    `INSERT INTO page_content (brand_id, page_key, field_key, value_ar)
     VALUES ('mirad', $1, $2, $3)
     ON CONFLICT (brand_id, page_key, field_key)
     DO UPDATE SET value_ar = EXCLUDED.value_ar, updated_at = now()`,
    [page, field, value],
  )
}

export async function PUT(request: Request) {
  const { response } = await authorize("manage_live_editor", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  const page = body?.page ?? ""
  if (!PAGE_KEYS.includes(page)) return jsonError("صفحة غير معروفة.")

  try {
    // حفظ/استعادة حقل واحد — زر الحفظ المستقل في المحرر.
    if (typeof body?.field === "string" && body.field.trim()) {
      const field = body.field.trim()
      if (body.reset) {
        await deleteField(page, field)
      } else if (typeof body.value === "string" && body.value.trim()) {
        await upsertField(page, field, body.value)
      } else {
        await deleteField(page, field)
      }
      await invalidateStorefrontCache()
      return Response.json({ ok: true, page, field })
    }

    // استعادة الصفحة كاملة أو حفظ مجموعة حقول (توافق قديم).
    if (body?.reset) {
      await dbMutate(`DELETE FROM page_content WHERE brand_id = 'mirad' AND page_key = $1`, [page])
      await invalidateStorefrontCache()
      return Response.json({ ok: true })
    }

    const values = body?.values ?? {}
    await dbMutate(`DELETE FROM page_content WHERE brand_id = 'mirad' AND page_key = $1`, [page])
    for (const [field, value] of Object.entries(values)) {
      if (typeof value !== "string" || !value.trim()) continue
      await upsertField(page, field, value)
    }
    await invalidateStorefrontCache()
    return Response.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
