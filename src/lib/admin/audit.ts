/**
 * سجل التعديلات الإداري — معزول لكل براند.
 * التسجيل لا يُفشل العملية الأصلية أبداً.
 */
import { dbMutate, dbQuery } from "@/lib/db/runtime"

export type AuditEntry = {
  id: number
  brand_id: string
  actor_email: string | null
  action: string
  target: string | null
  created_at: string
}

export async function logAdminActivity(input: {
  brand: "mirad" | "dreyyoo"
  actor?: string | null
  action: string
  target?: string | null
}): Promise<void> {
  try {
    await dbMutate(
      `INSERT INTO admin_audit_log (brand_id, actor_email, action, target)
       VALUES ($1, $2, $3, $4)`,
      [
        input.brand,
        input.actor ?? null,
        input.action.slice(0, 120),
        (input.target ?? "").slice(0, 200) || null,
      ],
    )
  } catch {
    // السجل ثانوي: لا يُفشل الحفظ الأصلي.
  }
}

export async function listAdminActivity(
  brand: "mirad" | "dreyyoo",
  limit = 100,
): Promise<AuditEntry[]> {
  const safeLimit = Math.min(200, Math.max(1, Math.round(limit)))
  return dbQuery<AuditEntry>(
    `SELECT id, brand_id, actor_email, action, target, created_at
     FROM admin_audit_log
     WHERE brand_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [brand, safeLimit],
  )
}
