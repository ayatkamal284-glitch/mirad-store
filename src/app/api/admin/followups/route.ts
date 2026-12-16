/**
 * /api/admin/followups
 * GET:  سجل متابعة الـ 4 أسابيع للبراند النشط (مرتبط برقم الهاتف المطبّع).
 * POST: حفظ/تحديث سجل عميلة واحد. الصف فريد لكل (براند، هاتف مطبّع)
 *       حتى تُجمع التجديدات والمتابعات لنفس العميلة.
 */
import { authorize } from "@/lib/auth/server"
import { apiError, jsonError, readJsonBody } from "@/lib/api/server"
import { dbMutate, dbQuery } from "@/lib/db/runtime"
import { invalidateStorefrontCache } from "@/lib/cache/redis"
import { logAdminActivity } from "@/lib/admin/audit"
import type { FollowupRow } from "@/lib/admin/followups"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Payload = {
  phone?: string
  phone_normalized?: string
  customer_name?: string
  program_type?: string
  program_name?: string
  renewal_count?: number
  weeks?: boolean[]
  closing_sent?: boolean
  closing_sent_at?: string | null
  form_received?: boolean
  inbody_received?: boolean
  weekly_notes?: Record<string, string>
  history?: Array<Record<string, unknown>>
}

type Body = { brand?: string; record?: Payload }

function resolveBrand(value: string | null | undefined): "mirad" | "dreyyoo" {
  return value === "dreyyoo" ? "dreyyoo" : "mirad"
}

function normalizePhone(phone: string): string {
  return (phone ?? "").replace(/\D/g, "").slice(-10)
}

export async function GET(request: Request) {
  const { response } = await authorize("view_customers", request)
  if (response) return response
  const brand = resolveBrand(new URL(request.url).searchParams.get("brand"))
  try {
    const rows = await dbQuery<FollowupRow>(
      `SELECT * FROM customer_followups
       WHERE brand_id = $1
       ORDER BY updated_at DESC
       LIMIT 500`,
      [brand],
    )
    return Response.json({ brand, followups: rows })
  } catch (error) {
    return apiError(error)
  }
}

export async function POST(request: Request) {
  const { admin, response } = await authorize("update_order_status", request)
  if (response) return response
  const body = await readJsonBody<Body>(request)
  const brand = resolveBrand(body?.brand)
  const input = body?.record

  const phone = (input?.phone ?? "").trim()
  const normalized =
    (input?.phone_normalized ?? "").replace(/\D/g, "").slice(-10) || normalizePhone(phone)
  const name = (input?.customer_name ?? "").trim().slice(0, 120)
  if (!phone || normalized.length < 10) return jsonError("رقم الهاتف غير صالح.")
  if (!name) return jsonError("اسم العميلة مطلوب.")

  const weeks = Array.isArray(input?.weeks) ? input.weeks : []
  const week = (index: number) => (weeks[index] ? 1 : 0)
  const renewal = Math.max(1, Math.round(Number(input?.renewal_count) || 1))
  const closingSent = input?.closing_sent ? 1 : 0
  const closingAt = closingSent
    ? input?.closing_sent_at ?? new Date().toISOString()
    : null

  try {
    const rows = await dbMutate<FollowupRow>(
      `INSERT INTO customer_followups
        (brand_id, phone_normalized, phone, customer_name, program_type, program_name,
         renewal_count, week1, week2, week3, week4, closing_sent, closing_sent_at,
         form_received, inbody_received, weekly_notes, history, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
               $14, $15, $16::jsonb, $17::jsonb, now())
       ON CONFLICT (brand_id, phone_normalized) DO UPDATE SET
         phone = EXCLUDED.phone,
         customer_name = EXCLUDED.customer_name,
         program_type = EXCLUDED.program_type,
         program_name = EXCLUDED.program_name,
         renewal_count = EXCLUDED.renewal_count,
         week1 = EXCLUDED.week1, week2 = EXCLUDED.week2,
         week3 = EXCLUDED.week3, week4 = EXCLUDED.week4,
         closing_sent = EXCLUDED.closing_sent,
         closing_sent_at = EXCLUDED.closing_sent_at,
         form_received = EXCLUDED.form_received,
         inbody_received = EXCLUDED.inbody_received,
         weekly_notes = EXCLUDED.weekly_notes,
         history = EXCLUDED.history,
         updated_at = now()
       RETURNING *`,
      [
        brand,
        normalized,
        phone,
        name,
        (input?.program_type ?? "").trim() || "متابعة مستقلة",
        (input?.program_name ?? "").trim() || null,
        renewal,
        week(0),
        week(1),
        week(2),
        week(3),
        closingSent,
        closingAt,
        input?.form_received ? 1 : 0,
        input?.inbody_received ? 1 : 0,
        JSON.stringify(input?.weekly_notes ?? {}),
        JSON.stringify(input?.history ?? []),
      ],
    )
    await invalidateStorefrontCache(brand)
    await logAdminActivity({
      brand,
      actor: admin?.email,
      action: "حفظ سجل متابعة",
      target: `${name} - ${normalized} - تجديد ${renewal}`,
    })
    return Response.json({ ok: true, brand, followup: rows[0] ?? null })
  } catch (error) {
    return apiError(error)
  }
}
