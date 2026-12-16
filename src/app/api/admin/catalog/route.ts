/**
 * /api/admin/catalog
 * حفظ/حذف/استعادة أصناف الكتالوج في Neon. Super Admin فقط.
 * الحذف ناعم (is_deleted = 1) حفاظاً على مراجع الطلبات والتقييمات.
 *
 * كل عملية تخص برانداً واحداً (brand في الطلب، والافتراضي مِيرَاد) وتُبطل
 * كاش ذلك البراند فقط. صف الكتالوج يحمل SKU على مستوى الصنف بينما المتغيرات
 * داخل metadata_json، لذلك نبحث عن الصف بـ id أو الاسم أولاً ثم نُحدّثه حتى
 * لا يُنشأ صنف مكرر عند حفظ صنف أساسي.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery } from "@/lib/db/runtime"
import { catalogItemToParams, rowToCatalogItem, type CatalogRow } from "@/lib/db/mappers"
import { miradItems, type MiradItem } from "@/lib/catalog/mirad"
import { dreyyooItems } from "@/lib/catalog/dreyyoo"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Body = {
  action?: "save" | "delete" | "reset"
  item?: MiradItem
  id?: number
  brand?: string
}

type StoreBrand = "mirad" | "dreyyoo"

function resolveBrand(value: string | undefined): StoreBrand {
  return value === "dreyyoo" ? "dreyyoo" : "mirad"
}

const INSERT = `INSERT INTO catalog_items
  (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price,
   compare_at_price, sku, stock_quantity, is_available, is_featured, image_url,
   package_items_json, metadata_json, sort_order, is_deleted, updated_at)
  VALUES ($17, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 0, now())
  ON CONFLICT (brand_id, sku) DO UPDATE SET
    name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en,
    description_ar = EXCLUDED.description_ar, description_en = EXCLUDED.description_en,
    type = EXCLUDED.type, weight = EXCLUDED.weight, price = EXCLUDED.price,
    compare_at_price = EXCLUDED.compare_at_price, stock_quantity = EXCLUDED.stock_quantity,
    is_available = EXCLUDED.is_available, is_featured = EXCLUDED.is_featured,
    image_url = EXCLUDED.image_url, package_items_json = EXCLUDED.package_items_json,
    metadata_json = EXCLUDED.metadata_json, sort_order = EXCLUDED.sort_order,
    is_deleted = 0, updated_at = now()
  RETURNING *`

const UPDATE = `UPDATE catalog_items SET
   name_ar = $1, name_en = $2, description_ar = $3, description_en = $4,
   type = $5, weight = $6, price = $7, compare_at_price = $8, sku = $9,
   stock_quantity = $10, is_available = $11, is_featured = $12, image_url = $13,
   package_items_json = $14, metadata_json = $15, sort_order = $16,
   is_deleted = 0, updated_at = now()
 WHERE brand_id = $17 AND id = $18
 RETURNING *`

/** يستجيب بعد إبطال كاش المتجر وتسجيل العملية حتى تظهر التعديلات فوراً وتُسجّل بدقة. */
async function respond(
  payload: Record<string, unknown>,
  brand: StoreBrand,
  audit: { actor?: string | null; action: string; target: string },
): Promise<Response> {
  await invalidateStorefrontCache(brand)
  await logAdminActivity({
    brand,
    actor: audit.actor,
    action: audit.action,
    target: audit.target,
  })
  return Response.json(payload)
}

/** يختار صف قاعدة البيانات المقابل: المعرّف أولاً ثم الاسم، ضمن البراند. */
async function resolveTargetId(
  itemId: number,
  name: string,
  brand: StoreBrand,
): Promise<number | null> {
  const rows = await dbQuery<{ id: number }>(
    `SELECT id FROM catalog_items
     WHERE brand_id = $3 AND (id = $1 OR name_ar = $2)
     ORDER BY (id = $1) DESC, id ASC
     LIMIT 1`,
    [itemId, name, brand],
  )
  return rows[0]?.id ?? null
}

export async function POST(request: Request) {
  const { admin, response } = await authorize("manage_catalog", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  if (!body?.action) return jsonError("العملية مطلوبة.")
  const brand = resolveBrand(body.brand)

  try {
    if (body.action === "save") {
      const item = body.item
      if (!item || typeof item.name !== "string" || !item.name.trim()) {
        return jsonError("بيانات الصنف غير مكتملة.")
      }
      const params = catalogItemToParams(item)
      const targetId = await resolveTargetId(item.id, item.name, brand)
      const rows = targetId
        ? await dbMutate<CatalogRow>(UPDATE, [...params, brand, targetId])
        : await dbMutate<CatalogRow>(INSERT, [...params, brand])
      return respond(
        { ok: true, brand, item: rows[0] ? rowToCatalogItem(rows[0]) : null },
        brand,
        { actor: admin?.email, action: "حفظ صنف", target: item.name },
      )
    }

    const targetId = Number(body.id)
    if (!Number.isFinite(targetId)) return jsonError("معرّف الصنف غير صالح.")
    // الكتالوج الأساسي الثابت لكل براند.
    const base =
      brand === "mirad"
        ? miradItems.find((item) => item.id === targetId)
        : dreyyooItems.find((item) => item.id === targetId)

    if (body.action === "delete") {
      const rowId = await resolveTargetId(targetId, base?.name ?? "", brand)
      if (rowId) {
        await dbMutate(
          `UPDATE catalog_items SET is_deleted = 1, updated_at = now() WHERE id = $1 AND brand_id = $2`,
          [rowId, brand],
        )
      }
      return respond({ ok: true, brand }, brand, {
        actor: admin?.email,
        action: "حذف صنف",
        target: base?.name ?? String(targetId),
      })
    }

    if (body.action === "reset") {
      if (!base) return jsonError("هذا الصنف ليس من الكتالوج الأساسي.")
      const params = catalogItemToParams(base)
      const rowId = await resolveTargetId(targetId, base.name, brand)
      const rows = rowId
        ? await dbMutate<CatalogRow>(UPDATE, [...params, brand, rowId])
        : await dbMutate<CatalogRow>(INSERT, [...params, brand])
      return respond(
        { ok: true, brand, item: rows[0] ? rowToCatalogItem(rows[0]) : null },
        brand,
        { actor: admin?.email, action: "استعادة صنف أساسي", target: base.name },
      )
    }

    return jsonError("عملية غير معروفة.")
  } catch (error) {
    return apiError(error)
  }
}
