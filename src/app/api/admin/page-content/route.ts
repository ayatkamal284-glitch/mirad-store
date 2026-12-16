/**
 * /api/admin/page-content
 * حفظ أو استعادة نصوص صفحات المتجر (Live Editor). Super Admin فقط.
 *
 * يقبل:
 * - { page, field, value, brand }   حفظ حقل واحد (زر حفظ مستقل).
 * - { page, field, reset, brand }   استعادة حقل واحد للافتراضي.
 * - { page, values, brand }         حفظ مجموعة حقول مرة واحدة (توافق قديم).
 * - { page, reset, brand }          استعادة الصفحة كاملة.
 *
 * كل براند له صفوفه المستقلة في page_content ويُبطل كاشه وحده.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate } from "@/lib/db/runtime"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = {
  page?: string
  field?: string
  value?: string
  values?: Record<string, string>
  reset?: boolean
  brand?: string
}

const PAGE_KEYS = ["home", "products", "packages", "about", "contact", "policies", "site", "whatsapp", "cart"]

function resolveBrand(value: string | undefined): "mirad" | "dreyyoo" {
  return value === "dreyyoo" ? "dreyyoo" : "mirad"
}

async function deleteField(brand: string, page: string, field: string): Promise<void> {
  await dbMutate(
    `DELETE FROM page_content WHERE brand_id = $1 AND page_key = $2 AND field_key = $3`,
    [brand, page, field],
  )
}

async function upsertField(
  brand: string,
  page: string,
  field: string,
  value: string,
): Promise<void> {
  await dbMutate(
    `INSERT INTO page_content (brand_id, page_key, field_key, value_ar)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (brand_id, page_key, field_key)
     DO UPDATE SET value_ar = EXCLUDED.value_ar, updated_at = now()`,
    [brand, page, field, value],
  )
}

export async function PUT(request: Request) {
  const { admin, response } = await authorize("manage_live_editor", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  const page = body?.page ?? ""
  const brand = resolveBrand(body?.brand)
  if (!PAGE_KEYS.includes(page)) return jsonError("صفحة غير معروفة.")

  try {
    // حفظ/استعادة حقل واحد — زر الحفظ المستقل في المحرر.
    if (typeof body?.field === "string" && body.field.trim()) {
      const field = body.field.trim()
      if (body.reset) {
        await deleteField(brand, page, field)
      } else if (typeof body.value === "string" && body.value.trim()) {
        await upsertField(brand, page, field, body.value)
      } else {
        await deleteField(brand, page, field)
      }
      await invalidateStorefrontCache(brand)
      await logAdminActivity({
        brand,
        actor: admin?.email,
        action: body.reset ? "استعادة نص صفحة" : "حفظ نص صفحة",
        target: field,
      })
      return Response.json({ ok: true, brand, page, field })
    }

    // استعادة الصفحة كاملة أو حفظ مجموعة حقول (توافق قديم).
    if (body?.reset) {
      await dbMutate(
        `DELETE FROM page_content WHERE brand_id = $1 AND page_key = $2`,
        [brand, page],
      )
      await invalidateStorefrontCache(brand)
      await logAdminActivity({
        brand,
        actor: admin?.email,
        action: "استعادة صفحة كاملة",
        target: page,
      })
      return Response.json({ ok: true, brand })
    }

    const values = body?.values ?? {}
    await dbMutate(`DELETE FROM page_content WHERE brand_id = $1 AND page_key = $2`, [
      brand,
      page,
    ])
    for (const [field, value] of Object.entries(values)) {
      if (typeof value !== "string" || !value.trim()) continue
      await upsertField(brand, page, field, value)
    }
    await invalidateStorefrontCache(brand)
    await logAdminActivity({
      brand,
      actor: admin?.email,
      action: "حفظ نصوص صفحة",
      target: `${page} - ${Object.keys(values).length} حقل`,
    })
    return Response.json({ ok: true, brand })
  } catch (error) {
    return apiError(error)
  }
}
